# ruff: noqa: F403, F405, E402
"""Importação de relatórios da B3 e de planilhas personalizadas (.xlsx ou TSV colado).

Fluxo: `analisar` monta a prévia (nada é gravado); `importar` reanalisa o mesmo arquivo e grava as linhas novas
(e as "verificar" escolhidas). Duplicidade é conferida contra tudo o que já existe (planilha, digitação ou
importação anterior) pela soma diária de quantidade/valor por ativo e evento — a planilha pode ter agrupado
execuções do mesmo dia — e por um hash por linha, que torna a reimportação idempotente.
"""

import csv
import io
import re
import zipfile
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from itertools import islice

from openpyxl import load_workbook

from ...dominio import MOEDAS, TIPOS_TESOURO
from ...seguranca import LINHAS_MAXIMAS, tamanho_descompactado_excedido
from .. import tesouro

ORIGEM_B3 = "b3"
ORIGEM_PLANILHA_OPERACOES = "planilha_operacoes"
ORIGEM_PLANILHA_PROVENTOS = "planilha_proventos"
TAMANHO_MAXIMO = 10 * 1024 * 1024
_TOLERANCIA_VALOR = Decimal("0.05")


from .modelos import *  # noqa: F403, F405
from .modelos import (
    _COLUNAS_OPCIONAIS,
    _EVENTOS_PLANILHA_PROVENTOS,
    _MERCADOS_ACEITOS,
    _MOTIVOS_IGNORADOS,
    _OPERACOES_MOVIMENTACAO,
    _PROVENTOS,
    _RELATORIOS,
    _normalizar,
)

# ---------- Leitura do arquivo ----------

def _decimal(valor) -> Decimal | None:
    if valor is None:
        return None
    if isinstance(valor, int | float | Decimal):
        return Decimal(str(valor))
    texto = str(valor).replace("R$", "").replace("\u00a0", "").strip()
    if texto in ("", "-", "—"):
        return None
    # Texto da B3 é pt-BR: vírgula decimal e ponto de milhar ("1.350" = mil trezentos e cinquenta).
    if "," in texto or re.fullmatch(r"-?\d{1,3}(\.\d{3})+", texto):
        texto = texto.replace(".", "").replace(",", ".")
    try:
        return Decimal(texto)
    except InvalidOperation as erro:
        raise ExtratoInvalido(f"Valor numérico inválido: {valor!r}") from erro


def _data(valor) -> date | None:
    if isinstance(valor, datetime):
        return valor.date()
    if isinstance(valor, date):
        return valor
    texto = str(valor or "").strip()
    for formato in ("%d/%m/%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(texto, formato).date()
        except ValueError:
            continue
    return None


def _ler_planilha(conteudo: bytes) -> list[tuple]:
    if len(conteudo) > TAMANHO_MAXIMO:
        raise ExtratoInvalido("Arquivo maior que 10 MB")
    if not zipfile.is_zipfile(io.BytesIO(conteudo)):
        if conteudo.startswith(b"PK"):
            raise ExtratoInvalido("Planilha .xlsx corrompida")
        try:
            texto = conteudo.decode("utf-8-sig")
        except UnicodeDecodeError as erro:
            raise ExtratoInvalido("O conteúdo colado deve ser texto UTF-8 separado por tabulações.") from erro
        if "\x00" in texto:
            raise ExtratoInvalido("O conteúdo colado deve ser texto separado por tabulações.")
        linhas = [tuple(linha) for linha in csv.reader(io.StringIO(texto), delimiter="\t")]
        if len(linhas) > LINHAS_MAXIMAS:
            raise ExtratoInvalido(f"Planilha com mais de {LINHAS_MAXIMAS} linhas: divida o período do relatório")
        return linhas
    try:
        excedido = tamanho_descompactado_excedido(conteudo)
    except zipfile.BadZipFile as erro:
        raise ExtratoInvalido("Planilha .xlsx corrompida") from erro
    if excedido:
        raise ExtratoInvalido("Planilha grande demais quando descompactada")
    try:
        livro = load_workbook(io.BytesIO(conteudo), read_only=True, data_only=True)
    except Exception as erro:
        raise ExtratoInvalido(f"Não foi possível abrir a planilha: {erro}") from erro
    try:
        planilha = livro.worksheets[0]
        # A B3 grava a dimensão como "A1": sem isto o modo read_only lê só a primeira linha.
        planilha.reset_dimensions()
        linhas = [tuple(linha) for linha in islice(planilha.iter_rows(values_only=True), LINHAS_MAXIMAS + 1)]
    finally:
        livro.close()
    if len(linhas) > LINHAS_MAXIMAS:
        raise ExtratoInvalido(f"Planilha com mais de {LINHAS_MAXIMAS} linhas: divida o período do relatório")
    return linhas


def _mapear_cabecalho(linhas: list[tuple]) -> tuple[str, int, dict[str, int]]:
    for indice, linha in enumerate(linhas[:20]):
        nomes = {_normalizar(c): i for i, c in enumerate(linha) if c is not None}
        for relatorio, colunas in _RELATORIOS:
            if all(nome in nomes for nome in colunas if nome not in _COLUNAS_OPCIONAIS):
                return relatorio, indice, {
                    campo: nomes[nome] for nome, campo in colunas.items() if nome in nomes
                }
    raise ExtratoInvalido(
        "Formato não reconhecido. Use os relatórios Negociação, Movimentação ou Proventos recebidos da Área do "
        "Investidor da B3, ou os modelos personalizados do app (.xlsx ou dados colados separados por tabulações)."
    )


def _ticker_negociacao(codigo: str, mercado: str) -> str:
    codigo = codigo.strip().upper()
    if mercado == "mercado fracionario" and re.fullmatch(r"[A-Z0-9]{4}\d{1,2}F", codigo):
        return codigo[:-1]
    return codigo


def _classe_inferida(ticker: str, nome: str | None, mercado: str | None = None) -> str:
    nome_n = _normalizar(nome)
    if mercado and mercado.startswith("opcao"):
        return "OPÇÃO"
    if "fiagro" in nome_n:
        return "FIAGRO"
    if re.search(r"imobiliari|\bfii\b|\bimob\b", nome_n):
        return "FII"
    if re.search(r"\betf\b|indice|index|ishares", nome_n):
        return "ETF"
    if re.fullmatch(r"[A-Z]{4}3[2-5]|[A-Z]{4}39", ticker):
        return "BDR"
    if ticker.endswith("11") and not nome_n:
        return "FII"
    return "AÇÃO"


def _texto_campo(valor) -> str:
    if valor is None:
        return ""
    if isinstance(valor, datetime):
        return valor.date().isoformat()
    if isinstance(valor, date):
        return valor.isoformat()
    return str(valor).strip()


def ler(conteudo: bytes, correcoes: dict[int, dict[str, str]] | None = None) -> tuple[str, list[Linha]]:
    planilha = _ler_planilha(conteudo)
    relatorio, cabecalho, colunas = _mapear_cabecalho(planilha)
    linhas: list[Linha] = []
    for numero, bruta in enumerate(planilha[cabecalho + 1:], start=cabecalho + 2):
        valor = {campo: (bruta[i] if i < len(bruta) else None) for campo, i in colunas.items()}
        if all(v in (None, "") for v in valor.values()):
            continue
        if relatorio == "PLANILHA_OPERACOES":
            valor.update((correcoes or {}).get(numero, {}))
            dia = _data(valor.get("data"))
            instituicao = str(valor.get("instituicao") or "").strip() or None
            try:
                qtd = _decimal(valor.get("quantidade")) or Decimal(0)
            except ExtratoInvalido:
                qtd = Decimal(0)
            try:
                preco = _decimal(valor.get("preco")) or Decimal(0)
            except ExtratoInvalido:
                preco = Decimal(0)
            linha = _linha_planilha_operacoes(numero, dia, valor, qtd, preco, instituicao)
            linha.campos = {
                campo: _texto_campo(valor.get(campo))
                for campo in (
                    "ticker", "classe", "data", "evento", "quantidade", "preco", "taxas", "instituicao", "irrf",
                    "moeda",
                )
            }
            linhas.append(linha)
            continue
        if relatorio == "PLANILHA_PROVENTOS":
            linhas.append(_linha_planilha_proventos(numero, valor))
            continue
        dia = _data(valor["data"])
        if dia is None:
            continue  # rodapé/total
        qtd = _decimal(valor["quantidade"]) or Decimal(0)
        preco = _decimal(valor["preco"]) or Decimal(0)
        total = _decimal(valor.get("valor"))
        instituicao = str(valor.get("instituicao") or "").strip() or None
        if relatorio == "NEGOCIACAO":
            linhas.append(_linha_negociacao(numero, dia, valor, qtd, preco, total, instituicao))
        elif relatorio == "PLANILHA_OPERACOES":
            linhas.append(_linha_planilha_operacoes(numero, dia, valor, qtd, preco, instituicao))
        else:
            if relatorio == "PROVENTOS":
                valor["sentido"] = "Credito"
            linhas.append(_linha_movimentacao(numero, dia, valor, qtd, preco, total, instituicao, relatorio))
    if not linhas:
        raise ExtratoInvalido("O relatório não tem lançamentos.")
    return relatorio, linhas


def _linha_negociacao(numero, dia, valor, qtd, preco, total, instituicao) -> Linha:
    tipo = _normalizar(valor["tipo"])
    mercado = _normalizar(valor["mercado"])
    codigo = str(valor["codigo"] or "").strip()
    descricao = f"{str(valor['tipo'] or '').strip()} · {str(valor['mercado'] or '').strip()}"
    linha = Linha(numero, "NEGOCIACAO", descricao, dia, None, "IGNORADA", instituicao=instituicao)
    if tipo not in ("compra", "venda") or not codigo:
        linha.status, linha.motivo = "ignorado", "Tipo de movimentação não reconhecido"
        return linha
    linha.ticker = _ticker_negociacao(codigo, mercado)
    if mercado not in _MERCADOS_ACEITOS:
        linha.status, linha.motivo = "ignorado", f"Mercado não suportado ({valor['mercado']}): lance manualmente"
        return linha
    if qtd <= 0 or preco <= 0:
        linha.status, linha.motivo = "ignorado", "Quantidade ou preço ausente"
        return linha
    linha.tipo, linha.evento = "OPERACAO", "C" if tipo == "compra" else "V"
    linha.quantidade = qtd if tipo == "compra" else -qtd
    linha.preco = preco
    linha.valor = total if total is not None else qtd * preco
    linha.classe = _classe_inferida(linha.ticker, None, mercado)
    return linha


def _linha_planilha_operacoes(numero, dia, valor, qtd, preco, instituicao) -> Linha:
    """Lê o layout simples: ativo, date, evento, qtd, preco, taxas, corretora, irrf, moeda."""
    from ...dominio import EVENTOS_PLANILHA_NAO_SUPORTADOS, EVENTOS_PLANILHA_OPERACOES

    ticker = str(valor["ticker"] or "").strip().upper()
    classe = str(valor.get("classe") or "").strip().upper()
    evento_bruto = str(valor.get("evento") or "").strip().upper()
    evento = EVENTOS_PLANILHA_OPERACOES.get(evento_bruto)
    moeda = str(valor.get("moeda") or "BRL").strip().upper()
    linha = Linha(
        numero, "PLANILHA_OPERACOES", "Planilha de operações", dia, ticker or None, "IGNORADA",
        instituicao=instituicao, moeda=moeda, origem=ORIGEM_PLANILHA_OPERACOES,
        evento_original=evento_bruto or None,
    )
    campos_invalidos = []
    for campo, nome in (("quantidade", "qtd"), ("preco", "preco"), ("taxas", "taxas"), ("irrf", "irrf")):
        if valor.get(campo) in (None, ""):
            continue
        try:
            _decimal(valor.get(campo))
        except ExtratoInvalido:
            campos_invalidos.append(nome)
    if dia is None:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: data ausente ou inválida"
    elif not re.fullmatch(r"[A-Z0-9]{1,16}", ticker):
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: ativo inválido ou ausente"
    elif len(classe) > 20:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: classe deve ter até 20 caracteres"
    elif not evento_bruto:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: coluna Evento vazia"
    elif campos_invalidos:
        linha.status, linha.motivo = (
            "ignorado",
            f"Linha {numero}: valor inválido no(s) campo(s) {', '.join(campos_invalidos)} "
            f"para o evento '{evento_bruto}'.",
        )
    elif evento is None:
        motivo = EVENTOS_PLANILHA_NAO_SUPORTADOS.get(evento_bruto)
        if motivo:
            linha.status, linha.motivo = (
                "ignorado",
                f"Linha {numero}: evento '{evento_bruto}' reconhecido, mas não suportado; {motivo}.",
            )
        else:
            linha.status, linha.motivo = (
                "ignorado",
                f"Linha {numero}: evento '{evento_bruto}' não reconhecido. Corrija a coluna Evento.",
            )
    else:
        taxas = (_decimal(valor.get("taxas")) or Decimal(0)).quantize(Decimal("0.01"))
        irrf = (_decimal(valor.get("irrf")) or Decimal(0)).quantize(Decimal("0.01"))
        quantidade = qtd
        daytrade = False

        if evento == "DAYTRADE":
            evento = "C" if qtd > 0 else "V"
            quantidade = qtd
            daytrade = True
            quantidade_valida = qtd != 0
            preco_valido = preco > 0
        elif evento in ("C", "V"):
            quantidade_valida = qtd > 0 if evento == "C" else qtd != 0
            preco_valido = preco > 0
            quantidade = qtd if evento == "C" else -abs(qtd)
        elif evento == "BONIFICACAO":
            quantidade_valida = qtd > 0
            preco_valido = preco > 0
        elif evento == "DESDOBRAMENTO":
            quantidade_valida = qtd != 0
            preco_valido = preco == 0
        elif evento == "TRANSFERENCIA":
            quantidade_valida = qtd != 0
            preco_valido = preco >= 0
        elif evento == "AMORTIZACAO":
            quantidade_valida = qtd > 0
            preco_valido = preco < 0
        elif evento == "R_CAP":
            quantidade_valida = qtd == 0
            preco_valido = preco > 0
        elif evento == "CISAO":
            quantidade_valida = qtd > 0
            preco_valido = preco <= 0
        elif evento == "VENDA_SUBSCRICAO":
            quantidade_valida = qtd != 0
            preco_valido = preco >= 0
            quantidade = -abs(qtd)
        else:
            quantidade_valida = qtd > 0
            preco_valido = preco >= 0
            quantidade = -qtd

        if taxas < 0 or irrf < 0:
            linha.status, linha.motivo = (
                "ignorado",
                f"Linha {numero}: taxas e IRRF não podem ser negativos para o evento '{evento_bruto}'.",
            )
        elif not quantidade_valida or not preco_valido:
            linha.status, linha.motivo = (
                "ignorado",
                f"Linha {numero}: quantidade/preço incompatíveis com o evento '{evento_bruto}'. "
                "Confira os sinais e os campos obrigatórios indicados nas instruções do modelo.",
            )
        else:
            linha.tipo, linha.evento = "OPERACAO", evento
            linha.quantidade = Decimal(0) if evento == "R_CAP" else quantidade
            linha.preco = -preco if evento == "R_CAP" else preco
            linha.valor = preco if evento == "R_CAP" else abs(qtd * preco)
            linha.taxas, linha.irrf = taxas, irrf
            linha.daytrade = daytrade
            linha.classe = classe or _classe_inferida(ticker, None)
    return linha


def _linha_planilha_proventos(numero: int, valor: dict) -> Linha:
    ticker = str(valor.get("ticker") or "").strip().upper()
    evento_bruto = str(valor.get("evento") or "").strip()
    evento = _EVENTOS_PLANILHA_PROVENTOS.get(_normalizar(evento_bruto))
    dia = _data(valor.get("data"))
    data_com_bruta = valor.get("data_com")
    data_com = _data(data_com_bruta)
    instituicao = str(valor.get("instituicao") or "").strip() or None
    moeda = str(valor.get("moeda") or "BRL").strip().upper()
    observacao = str(valor.get("observacao") or "").strip() or None
    linha = Linha(
        numero, "PLANILHA_PROVENTOS", f"Provento · {evento_bruto or 'sem tipo'}", dia, ticker or None,
        "IGNORADA", instituicao=instituicao, moeda=moeda, origem=ORIGEM_PLANILHA_PROVENTOS,
        evento_original=evento_bruto or None, data_com=data_com, observacao=observacao,
    )
    try:
        total = _decimal(valor.get("valor"))
        irrf = _decimal(valor.get("irrf")) or Decimal(0)
        taxas = _decimal(valor.get("taxas")) or Decimal(0)
    except ExtratoInvalido:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: valor, IRRF ou taxas inválidos"
        return linha

    if dia is None:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: data ausente ou inválida"
    elif not re.fullmatch(r"[A-Z0-9]{1,16}", ticker):
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: ativo inválido ou ausente"
    elif evento is None:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: tipo de provento não reconhecido ({evento_bruto})"
    elif total is None or total <= 0:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: valor do provento deve ser maior que zero"
    elif data_com_bruta not in (None, "") and data_com is None:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: data-com inválida"
    elif irrf < 0 or taxas < 0:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: IRRF e taxas não podem ser negativos"
    elif moeda not in MOEDAS:
        linha.status, linha.motivo = "ignorado", f"Linha {numero}: moeda deve ser BRL, USD ou EUR"
    else:
        linha.tipo, linha.evento = "PROVENTO", evento
        linha.valor, linha.irrf, linha.taxas = total, irrf, taxas
        linha.classe = _classe_inferida(ticker, None)
    return linha


def _linha_movimentacao(numero, dia, valor, qtd, preco, total, instituicao, relatorio="MOVIMENTACAO") -> Linha:
    movimentacao = _normalizar(valor["movimentacao"])
    produto = str(valor["produto"] or "").strip()
    ticker, _, nome = produto.partition(" - ")
    ticker = ticker.strip().upper() or None
    credito = _normalizar(valor["sentido"]).startswith("credito")
    descricao = str(valor["movimentacao"] or "").strip()
    if relatorio == "MOVIMENTACAO":
        descricao += f" · {'Crédito' if credito else 'Débito'}"
    linha = Linha(
        numero, relatorio, descricao, dia, ticker, "IGNORADA", instituicao=instituicao,
        nome_produto=nome.strip() or None,
    )
    valor_total = total if total is not None else qtd * preco
    if _normalizar(produto).startswith("tesouro"):
        return _linha_tesouro(linha, movimentacao, credito, produto, qtd, preco, valor_total)
    if not ticker or not re.fullmatch(r"[A-Z0-9]{4,12}", ticker):
        linha.status, linha.motivo = "ignorado", "Renda fixa ou produto sem código de negociação"
    elif movimentacao in _PROVENTOS and credito:
        if valor_total <= 0:
            linha.status, linha.motivo = "ignorado", "Provento sem valor"
        else:
            linha.tipo, linha.evento, linha.valor = "PROVENTO", _PROVENTOS[movimentacao], valor_total
            if movimentacao == "reembolso":
                linha.motivo = "Reembolso de provento de ações emprestadas (BTC): confira se foi JCP ou dividendo"
    elif movimentacao in _OPERACOES_MOVIMENTACAO and credito:
        evento = _OPERACOES_MOVIMENTACAO[movimentacao]
        if (evento == "R_CAP" and valor_total <= 0) or (
            evento != "R_CAP" and (qtd <= 0 or (evento == "AMORTIZACAO" and valor_total <= 0))
        ):
            linha.status, linha.motivo = "ignorado", "Quantidade ou valor ausente"
        else:
            linha.tipo, linha.evento = "OPERACAO", evento
            linha.quantidade = Decimal(0) if evento == "R_CAP" else qtd
            # Amortização reduz custo: preço negativo por cota (convenção do app).
            if evento == "AMORTIZACAO":
                linha.preco = -(valor_total / qtd).quantize(Decimal("0.00000001"))
            elif evento == "R_CAP":
                linha.preco = -valor_total
            else:
                linha.preco = Decimal(0)
            linha.valor = valor_total if evento in ("AMORTIZACAO", "R_CAP") else Decimal(0)
    else:
        linha.status = "ignorado"
        linha.motivo = _MOTIVOS_IGNORADOS.get(movimentacao) or (
            "Débito: sem lançamento correspondente no app" if not credito else
            f"Movimentação não importada ({valor['movimentacao']}): lance manualmente se necessário"
        )
    if linha.tipo != "IGNORADA" and ticker:
        linha.classe = _classe_inferida(ticker, linha.nome_produto)
    return linha


# Tesouro Direto na Movimentação: o título vem por nome e ano ("Tesouro IPCA+ 2035"); quantidade em frações.
_TESOURO_APLICACAO = {"compra", "aplicacao"}
_TESOURO_RESGATE = {"venda", "resgate", "resgate antecipado", "vencimento", "resgate no vencimento"}
_TESOURO_JUROS = {"juros", "rendimento", "cupom", "pagamento de juros", "juros semestrais"}


def _titulo_tesouro(produto: str) -> tuple[str, int] | None:
    encontrado = re.fullmatch(r"(tesouro .+?)\s+(\d{4})", _normalizar(produto))
    if not encontrado:
        return None
    tipo = next((t for t in TIPOS_TESOURO if _normalizar(t) == encontrado.group(1)), None)
    return (tipo, int(encontrado.group(2))) if tipo else None


def _linha_tesouro(linha: Linha, movimentacao: str, credito: bool, produto: str, qtd, preco, valor_total) -> Linha:
    titulo = _titulo_tesouro(produto)
    if titulo is None:
        linha.status, linha.motivo = "ignorado", f"Título do Tesouro não reconhecido ({produto}): lance em Renda fixa"
        return linha
    tipo, ano = titulo
    try:
        vencimentos = tesouro.catalogo().vencimentos(tipo, ano)
    except tesouro.TesouroIndisponivel:
        linha.status, linha.motivo = (
            "ignorado", "Preços do Tesouro indisponíveis: rode 'Tesouro Direto' em Atualizações e analise de novo"
        )
        return linha
    if len(vencimentos) != 1:
        linha.status, linha.motivo = "ignorado", f"Vencimento de {produto} não identificado: lance em Renda fixa"
        return linha
    vencimento = vencimentos[0]
    linha.tesouro = (tipo, vencimento)
    linha.ticker, linha.nome_produto, linha.classe = tesouro.codigo(tipo, vencimento), tesouro.nome(tipo, vencimento), "R.FIXA"
    if movimentacao in _TESOURO_APLICACAO or movimentacao in _TESOURO_RESGATE:
        if qtd <= 0 or (preco <= 0 and valor_total <= 0):
            linha.status, linha.motivo = "ignorado", "Quantidade ou valor ausente"
            return linha
        aplicacao = movimentacao in _TESOURO_APLICACAO
        linha.tipo, linha.evento = "OPERACAO", "C" if aplicacao else "V"
        linha.quantidade = qtd if aplicacao else -qtd
        linha.preco = preco if preco > 0 else (valor_total / qtd).quantize(Decimal("0.00000001"))
        linha.valor = valor_total if valor_total > 0 else qtd * linha.preco
        if not aplicacao:
            linha.motivo = "Resgate do Tesouro: IR e IOF retidos não vêm no extrato; ajuste o lançamento se quiser"
    elif movimentacao in _TESOURO_JUROS and credito:
        if valor_total <= 0:
            linha.status, linha.motivo = "ignorado", "Juros sem valor"
        else:
            linha.tipo, linha.evento, linha.valor = "PROVENTO", "JUROS_RF", valor_total
    else:
        linha.status = "ignorado"
        linha.motivo = f"Tesouro Direto: movimentação não importada ({movimentacao}); lance em Renda fixa se necessário"
    return linha


