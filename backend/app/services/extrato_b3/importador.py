# ruff: noqa: F403, F405, E402
"""Importação de relatórios da B3 e de planilhas personalizadas (.xlsx ou TSV colado).

Fluxo: `analisar` monta a prévia (nada é gravado); `importar` reanalisa o mesmo arquivo e grava as linhas novas
(e as "verificar" escolhidas). Duplicidade é conferida contra tudo o que já existe (planilha, digitação ou
importação anterior) pela soma diária de quantidade/valor por ativo e evento — a planilha pode ter agrupado
execuções do mesmo dia — e por um hash por linha, que torna a reimportação idempotente.
"""

import hashlib
import re
from collections import defaultdict
from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from ...models import Ativo, Corretora, Investidor, LoteImportacao, Operacao, Provento
from .. import corretoras as cadastro_corretoras
from .. import lotes, tesouro
from .leitor import ler

ORIGEM_B3 = "b3"
ORIGEM_PLANILHA_OPERACOES = "planilha_operacoes"
ORIGEM_PLANILHA_PROVENTOS = "planilha_proventos"
TAMANHO_MAXIMO = 10 * 1024 * 1024
_TOLERANCIA_VALOR = Decimal("0.05")


from .modelos import *  # noqa: F403, F405
from .modelos import _encontrar_corretora, _normalizar

# ---------- Análise contra o banco ----------

def _nome_corretora(instituicao: str) -> str:
    palavras = [p for p in re.split(r"[\s\-/.]+", _normalizar(instituicao).upper()) if p]
    while palavras and palavras[0] in ("BANCO", "BCO"):
        palavras.pop(0)
    return (palavras[0] if palavras else instituicao.strip().upper())[:60]


def _hash(investidor_id: int, linha: Linha, ocorrencia: int) -> str:
    base = "|".join(
        str(x) for x in (
            linha.origem, investidor_id, linha.relatorio, linha.data, linha.ticker, linha.evento,
            linha.quantidade.normalize(), linha.preco.normalize(), linha.valor.normalize(), linha.taxas.normalize(),
            linha.irrf.normalize(), linha.moeda, linha.instituicao, linha.data_com, linha.observacao, ocorrencia,
        )
    )
    return hashlib.sha256(base.encode()).hexdigest()


def _marcar_daytrade(linhas: list[Linha]) -> None:
    """Compra e venda do mesmo ativo no dia: quantidades iguais = day trade; diferentes = conferir manualmente."""
    grupos: dict[tuple, list[Linha]] = defaultdict(list)
    for linha in linhas:
        if linha.tipo == "OPERACAO" and linha.evento in ("C", "V"):
            grupos[(linha.data, linha.ticker)].append(linha)
    for grupo in grupos.values():
        compras = sum(lin.quantidade for lin in grupo if lin.evento == "C")
        vendas = -sum(lin.quantidade for lin in grupo if lin.evento == "V")
        if not compras or not vendas:
            continue
        for lin in grupo:
            if compras == vendas:
                lin.daytrade = True
            elif lin.status == "novo":
                lin.status = "verificar"
                lin.motivo = "Compra e venda no mesmo dia com quantidades diferentes: confira a parte em day trade"


def analisar(
    sessao: Session, investidor_id: int, conteudo: bytes, correcoes: dict[int, dict[str, str]] | None = None,
) -> Previa:
    relatorio, linhas = ler(conteudo, correcoes)
    validas = [lin for lin in linhas if lin.tipo != "IGNORADA"]

    ocorrencias: dict[tuple, int] = defaultdict(int)
    for linha in validas:
        chave = (linha.relatorio, linha.data, linha.ticker, linha.evento, linha.quantidade, linha.preco, linha.valor)
        ocorrencias[chave] += 1
        linha.hash = _hash(investidor_id, linha, ocorrencias[chave])

    origens = (ORIGEM_B3, ORIGEM_PLANILHA_OPERACOES, ORIGEM_PLANILHA_PROVENTOS)
    hashes = set(sessao.scalars(select(Operacao.hash_origem).where(Operacao.origem.in_(origens))))
    hashes |= set(sessao.scalars(select(Provento.hash_origem).where(Provento.origem.in_(origens))))
    for linha in validas:
        if linha.hash in hashes:
            linha.status, linha.motivo = "duplicado", "Já importado anteriormente"
    # Título do Tesouro já cadastrado: usa o código atual (pode ter sido renomeado). Só depois do hash, que usa o
    # código estável do título para a reimportação continuar idempotente.
    titulos: dict[tuple[str, date], Ativo | None] = {}
    for linha in validas:
        if linha.tesouro:
            if linha.tesouro not in titulos:
                titulos[linha.tesouro] = tesouro.ativo_do_titulo(sessao, *linha.tesouro, criar=False)
            if titulos[linha.tesouro] is not None:
                linha.ticker = titulos[linha.tesouro].ticker

    _marcar_daytrade(validas)
    comparacoes = _comparar_existentes(sessao, investidor_id, validas)

    ativos = {a.ticker: a for a in sessao.scalars(select(Ativo).where(Ativo.ticker.in_({lin.ticker for lin in validas})))}
    corretoras = cadastro_corretoras.indice(sessao)
    previa = Previa(relatorio, linhas, comparacoes=comparacoes)
    for linha in validas:
        if linha.status in ("novo", "verificar"):
            if linha.ticker not in ativos:
                previa.ativos_novos.setdefault(linha.ticker, linha.classe or "AÇÃO")
            if linha.instituicao:
                nome = _nome_corretora(linha.instituicao)
                if not _encontrar_corretora(corretoras, nome) and nome not in previa.corretoras_novas:
                    previa.corretoras_novas.append(nome)
    return previa


def _comparar_existentes(sessao: Session, investidor_id: int, linhas: list[Linha]) -> list[Comparacao]:
    """Compara valores agregados apenas para relatório, sem alterar as linhas de importação."""
    datas = [lin.data for lin in linhas if lin.data]
    if not datas:
        return []
    inicio, fim = min(datas), max(datas)
    existentes_op: dict[tuple, tuple[Decimal, Decimal, set[str]]] = defaultdict(
        lambda: (Decimal(0), Decimal(0), set())
    )
    for ticker, dia, evento, qtd, preco, moeda in sessao.execute(
        select(Ativo.ticker, Operacao.data, Operacao.evento, Operacao.quantidade, Operacao.preco, Operacao.moeda)
        .join(Ativo, Ativo.id == Operacao.ativo_id)
        .where(Operacao.investidor_id == investidor_id, Operacao.data.between(inicio, fim))
    ):
        chave = (ticker, dia, evento)
        quantidade, valor, moedas = existentes_op[chave]
        valor_operacao = abs(preco) if evento == "R_CAP" else abs(qtd * preco)
        existentes_op[chave] = (quantidade + abs(qtd), valor + valor_operacao, moedas | {moeda})
    existentes_prov: dict[tuple, tuple[Decimal, Decimal, set[str]]] = defaultdict(
        lambda: (Decimal(0), Decimal(0), set())
    )
    for ticker, dia, evento, valor, irrf, taxas, moeda in sessao.execute(
        select(
            Ativo.ticker, Provento.data_pagamento, Provento.evento, Provento.valor, Provento.irrf, Provento.taxas,
            Provento.moeda,
        )
        .join(Ativo, Ativo.id == Provento.ativo_id)
        .where(Provento.investidor_id == investidor_id, Provento.data_pagamento.between(inicio, fim))
    ):
        bruto, liquido, moedas = existentes_prov[(ticker, dia, evento)]
        existentes_prov[(ticker, dia, evento)] = (
            bruto + valor, liquido + valor - irrf - taxas, moedas | {moeda}
        )

    grupos: dict[tuple, list[Linha]] = defaultdict(list)
    for linha in linhas:
        grupos[(linha.tipo, linha.ticker, linha.data, linha.evento)].append(linha)
    comparacoes = []
    for (tipo, ticker, dia, evento), grupo in grupos.items():
        moedas_importadas = {lin.moeda for lin in grupo}
        existentes = existentes_op if tipo == "OPERACAO" else existentes_prov
        registro_existente = existentes.get((ticker, dia, evento), (Decimal(0), Decimal(0), set()))
        moeda = (
            next(iter(moedas_importadas))
            if len(moedas_importadas) == 1 and moedas_importadas == registro_existente[2]
            else None
        )
        if tipo == "OPERACAO":
            existente, valor_existente, moedas_existentes = existentes_op.get(
                (ticker, dia, evento), (Decimal(0), Decimal(0), set())
            )
            total = sum((abs(lin.quantidade) for lin in grupo), Decimal(0))
            valor_total = sum((abs(lin.valor) for lin in grupo), Decimal(0))
            igual_valor = (
                valor_total == 0 and valor_existente == 0
                or moeda is not None and abs(valor_total - valor_existente) <= _TOLERANCIA_VALOR
            )
            igual = existente == total and igual_valor
            tipo_comparacao = "OPERACAO"
            compara_liquido = False
        else:
            bruto, liquido, moedas_existentes = existentes_prov.get(
                (ticker, dia, evento), (Decimal(0), Decimal(0), set())
            )
            existente = bruto
            total = sum((lin.valor for lin in grupo), Decimal(0))
            valor_total = total
            tolerancia = max(_TOLERANCIA_VALOR, total * Decimal("0.005"))
            compara_liquido = abs(liquido - total) < abs(bruto - total)
            valor_existente = liquido if compara_liquido else bruto
            igual = moeda is not None and min(abs(bruto - total), abs(liquido - total)) <= tolerancia
            tipo_comparacao = "PROVENTO"
        if existente or valor_existente:
            valor_importado_comparavel = valor_total if moeda else None
            valor_existente_comparavel = valor_existente if moeda else None
            comparacoes.append(
                Comparacao(
                    ticker=ticker,
                    data=dia,
                    evento=evento,
                    tipo=tipo_comparacao,
                    status="duplicado" if igual else "verificar",
                    moeda=moeda,
                    quantidade_extrato=total if tipo == "OPERACAO" else None,
                    quantidade_existente=existente if tipo == "OPERACAO" else None,
                    diferenca_quantidade=total - existente if tipo == "OPERACAO" else None,
                    valor_extrato=valor_importado_comparavel,
                    valor_existente=valor_existente_comparavel,
                    diferenca_valor=(
                        valor_importado_comparavel - valor_existente_comparavel
                        if valor_importado_comparavel is not None and valor_existente_comparavel is not None
                        else None
                    ),
                    observacao=(
                        (
                            "Valor líquido do app (valor menos IRRF e taxas) comparado ao valor da linha."
                            if compara_liquido
                            else "Valor bruto do app comparado ao valor da linha."
                        )
                        if moeda and tipo == "PROVENTO"
                        else "Valor bruto na moeda da linha; taxas e IRRF não entram nesta comparação."
                        if moeda
                        else "Valores monetários não comparados porque há mais de uma moeda ou as moedas divergem."
                    ),
                )
            )
    return sorted(comparacoes, key=lambda item: (item.data, item.ticker, item.evento))


# ---------- Gravação ----------

def importar(
    sessao: Session, investidor_id: int, conteudo: bytes, incluir: set[int], arquivo: str | None = None,
    correcoes: dict[int, dict[str, str]] | None = None,
) -> Resultado:
    """Grava as linhas "novo" e as "verificar" cujo número está em `incluir`, num lote que pode ser desfeito."""
    if sessao.get(Investidor, investidor_id) is None:
        raise ExtratoInvalido("Investidor não encontrado")
    previa = analisar(sessao, investidor_id, conteudo, correcoes)
    resultado = Resultado()
    ativos = {a.ticker: a for a in sessao.scalars(select(Ativo))}
    corretoras = cadastro_corretoras.indice(sessao)
    lote: LoteImportacao | None = None
    titulos_tesouro: list[Ativo] = []

    def lote_id() -> int:
        nonlocal lote
        if lote is None:
            tipo_lote = {
                "PLANILHA_OPERACOES": "PLANILHA_OPERACOES",
                "PLANILHA_PROVENTOS": "PLANILHA_PROVENTOS",
            }.get(previa.relatorio, "EXTRATO_B3")
            lote = lotes.novo(sessao, tipo_lote, investidor_id, arquivo)
        return lote.id

    def ativo(linha: Linha) -> Ativo:
        if linha.ticker not in ativos:
            if linha.tesouro:
                novo = tesouro.ativo_do_titulo(sessao, *linha.tesouro)
                titulos_tesouro.append(novo)
                resultado.ativos_criados.append(novo.ticker)
                ativos[linha.ticker] = novo
                return novo
            novo = Ativo(
                ticker=linha.ticker, nome=linha.nome_produto, classe=previa.ativos_novos.get(linha.ticker, "AÇÃO"),
                moeda=linha.moeda, mercado="BVMF", cotacao_automatica=True,
            )
            sessao.add(novo)
            ativos[linha.ticker] = novo
            resultado.ativos_criados.append(linha.ticker)
        return ativos[linha.ticker]

    def corretora(linha: Linha) -> Corretora | None:
        if not linha.instituicao:
            return None
        nome = _nome_corretora(linha.instituicao)
        existente = _encontrar_corretora(corretoras, nome)
        if existente is None:
            existente = Corretora(nome=nome)
            sessao.add(existente)
            corretoras[cadastro_corretoras.normalizar(nome)] = {-1: existente}
            resultado.corretoras_criadas.append(nome)
        return existente

    for linha in previa.linhas:
        if linha.status != "novo" and not (linha.status == "verificar" and linha.numero in incluir):
            continue
        if linha.tipo == "OPERACAO":
            observacao = (
                "Importado do extrato B3"
                if linha.origem == ORIGEM_B3
                else "Importado de planilha de operações"
            )
            if linha.evento_original and linha.evento_original != linha.evento:
                observacao += f" · sigla informada: {linha.evento_original}"
            sessao.add(Operacao(
                investidor_id=investidor_id, ativo=ativo(linha), corretora=corretora(linha), data=linha.data,
                evento=linha.evento, quantidade=linha.quantidade, preco=linha.preco, taxas=linha.taxas, irrf=linha.irrf,
                moeda=linha.moeda, cambio=Decimal(1), daytrade=linha.daytrade,
                observacao=observacao,
                origem=linha.origem,
                hash_origem=linha.hash, lote_id=lote_id(),
            ))
            resultado.operacoes += 1
        elif linha.tipo == "PROVENTO":
            observacao = "Importado do extrato B3"
            if linha.origem == ORIGEM_PLANILHA_PROVENTOS:
                observacao = f"Tipo informado: {linha.evento_original or linha.evento}"
                if linha.observacao:
                    observacao += f" · {linha.observacao}"
            sessao.add(Provento(
                investidor_id=investidor_id, ativo=ativo(linha), corretora=corretora(linha),
                data_pagamento=linha.data, data_com=linha.data_com, evento=linha.evento, valor=linha.valor,
                irrf=linha.irrf, taxas=linha.taxas, moeda=linha.moeda, cambio=Decimal(1),
                observacao=observacao[:200], origem=linha.origem, hash_origem=linha.hash,
                lote_id=lote_id(),
            ))
            resultado.proventos += 1
    if lote is not None:
        lotes.contar(sessao, lote)
        resultado.lote_id = lote.id
    sessao.commit()
    titulos_tesouro += [
        ativos[lin.ticker] for lin in previa.linhas
        if lin.tesouro and lin.ticker in ativos and ativos[lin.ticker] not in titulos_tesouro
    ]
    if titulos_tesouro:
        try:
            tesouro.gravar_cotacoes(sessao, titulos_tesouro)
        except tesouro.TesouroIndisponivel:
            pass  # a cotação entra na próxima atualização do Tesouro
    return resultado
