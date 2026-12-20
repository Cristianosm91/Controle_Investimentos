"""Composição das visões de rentabilidade (Resumo, Dashboard, matriz de proventos) para a API."""

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import extract, func, select
from sqlalchemy.orm import Session

from ..models import Ativo, Provento
from . import analise as a
from . import rentabilidade as r
from .caixa import calcular_valor_investido
from .filtros_ativos import classificar_mercado, ids_filtrados
from .posicao import ZERO

_BENCHMARKS = ("ibov", "ifix", "cdi", "ipca")


@dataclass
class LinhaMensal:
    mes: r.Mes
    twr_acumulado: Decimal
    benchmark: r.Benchmark
    retorno_simples: Decimal | None
    tir_am: float | None
    acumulados: dict[str, Decimal | None]


def _retornos_mensais(
    dados: r.DadosRentabilidade,
    serie: list[r.Mes],
    indices: Sequence[int] | None = None,
) -> list[tuple[Decimal | None, float | None]]:
    movimentos: dict[date, list[r.Movimento]] = defaultdict(list)
    renda: dict[date, list[tuple[date, Decimal, bool]]] = defaultdict(list)
    for movimento in dados.movimentos:
        movimentos[r.fim_do_mes(movimento.data)].append(movimento)
    for _, _, dia, valor in dados.proventos:
        renda[r.fim_do_mes(dia)].append((dia, valor, False))
    for _, _, dia, valor in dados.alugueis:
        renda[r.fim_do_mes(dia)].append((dia, valor, True))

    alvo = range(len(serie)) if indices is None else indices
    resultado = []
    for i in alvo:
        mes = serie[i]
        inicio = r.fim_do_mes(mes.data.replace(day=1) - timedelta(days=1))
        patrimonio_inicial = serie[i - 1].mercado if i else ZERO
        movimentos_mes = movimentos.get(mes.data, [])
        renda_mes = renda.get(mes.data, [])
        conta = a.conta_periodo(
            movimentos_mes,
            renda_mes,
            inicio,
            mes.data,
            patrimonio_inicial,
            mes.mercado,
        )
        tir_aa = a.tir_periodo(
            movimentos_mes,
            [(dia, valor) for dia, valor, _ in renda_mes],
            conta,
            mes.data,
        )
        resultado.append((conta.retorno_simples, r.ao_mes(tir_aa)))
    return resultado


def _calcular(
    sessao: Session,
    investidor_ids: Sequence[int] | None,
    ate: date,
    classe: str | None = None,
    mercados: str | None = None,
    classes: str | None = None,
    ativos: str | None = None,
):
    classes_filtro = ",".join(filter(None, (classes, classe)))
    ativo_ids = ids_filtrados(sessao, mercados, classes_filtro, ativos)
    dados = r.carregar_dados(sessao, investidor_ids, ativo_ids)
    proventos = [(d, v) for _, _, d, v in dados.proventos]
    alugueis = [(d, v) for _, _, d, v in dados.alugueis]
    serie = r.serie_mensal(dados.movimentos, proventos, dados.precificacao, ate, alugueis=alugueis)
    bench = r.benchmarks_mensais(r.indices(sessao), [m.data for m in serie])
    return dados, serie, bench, ativo_ids


def _janela(
    serie: list[r.Mes],
    bench: list[r.Benchmark],
    dados: r.DadosRentabilidade,
    inicio: date | None,
    fim: date | None,
    calcular_metricas: bool = False,
) -> list[LinhaMensal]:
    """Recorta a série e recalcula os acumulados a partir do início da janela."""
    pares = [
        (i, m, b)
        for i, (m, b) in enumerate(zip(serie, bench, strict=True))
        if (not inicio or m.data >= inicio) and (not fim or m.data <= fim)
    ]
    twr_acc = r.acumular(m.twr for _, m, _ in pares)
    acumulados = {nome: r.acumular(getattr(b, nome) for _, _, b in pares) for nome in _BENCHMARKS}
    retornos = _retornos_mensais(dados, serie, [indice for indice, _, _ in pares]) if calcular_metricas else []
    return [
        LinhaMensal(
            m,
            twr_acc[i] or ZERO,
            b,
            retornos[i][0] if calcular_metricas else None,
            retornos[i][1] if calcular_metricas else None,
            {nome: acumulados[nome][i] for nome in _BENCHMARKS},
        )
        for i, (_, m, b) in enumerate(pares)
    ]


def mensal(
    sessao: Session, investidor_ids: Sequence[int] | None, inicio: date | None, fim: date | None,
    classe: str | None = None, mercados: str | None = None, classes: str | None = None, ativos: str | None = None,
) -> list[LinhaMensal]:
    dados, serie, bench, _ = _calcular(sessao, investidor_ids, date.today(), classe, mercados, classes, ativos)
    return _janela(serie, bench, dados, inicio, fim, calcular_metricas=True)


@dataclass
class Janela:
    nome: str
    inicio: date
    twr: Decimal | None
    benchmarks: dict[str, Decimal | None]


@dataclass
class Resumo:
    data_referencia: date | None
    patrimonio: Decimal
    investido: Decimal
    lucro_realizado: Decimal
    proventos_total: Decimal
    aluguel_total: Decimal
    proventos_12m: Decimal
    tir_aa: float | None
    janelas: list[Janela]
    proventos_mensais: list[tuple[date, Decimal]]


def resumo(
    sessao: Session,
    investidor_ids: Sequence[int] | None,
    classe: str | None = None,
    mercados: str | None = None,
    classes: str | None = None,
    ativos: str | None = None,
) -> Resumo:
    hoje = date.today()
    dados, serie, bench, ativo_ids = _calcular(sessao, investidor_ids, hoje, classe, mercados, classes, ativos)
    if not serie:
        return Resumo(None, ZERO, ZERO, ZERO, ZERO, ZERO, ZERO, None, [], [])

    atual = serie[-1]
    fim_mes_atual = atual.data
    inicio_ano = date(fim_mes_atual.year, 1, 31)
    um_ano = r.fim_do_mes(fim_mes_atual.replace(day=1) - timedelta(days=330))
    janelas = []
    for nome, inicio in (("Mês", fim_mes_atual), ("Ano", inicio_ano), ("12 meses", um_ano), ("Desde o início", serie[0].data)):
        linhas = _janela(serie, bench, dados, inicio, None)
        if not linhas:
            continue
        ultimo = linhas[-1]
        janelas.append(Janela(nome, linhas[0].mes.data.replace(day=1), ultimo.twr_acumulado, ultimo.acumulados))

    corte_12m = hoje - timedelta(days=365)
    aluguel_total = sum((v for _, _, _, v in dados.alugueis), ZERO)
    proventos_12m = sum((v for _, _, d, v in dados.proventos if d > corte_12m), ZERO)
    lucro_realizado = sum((m.lucro_trades + m.lucro_daytrade for m in serie), ZERO)
    renda = dados.proventos + dados.alugueis
    tir = r.tir(dados.movimentos, [(d, v) for _, _, d, v in renda], atual.mercado, hoje)
    investido = calcular_valor_investido(
        sessao,
        investidor_ids,
        classes_incluidas=[classe] if classe else None,
        ativo_ids=ativo_ids,
    ).valor_investido
    return Resumo(
        data_referencia=r.ultima_data_cotacao(sessao),
        patrimonio=atual.mercado,
        investido=investido,
        lucro_realizado=lucro_realizado,
        proventos_total=sum((v for _, _, _, v in dados.proventos), ZERO),
        aluguel_total=aluguel_total,
        proventos_12m=proventos_12m,
        tir_aa=tir,
        janelas=janelas,
        proventos_mensais=[(m.data, m.proventos) for m in serie[-12:]],
    )


# ---------- análise de um período ----------

@dataclass
class AnalisePeriodo:
    meses: int
    conta: a.ContaPeriodo
    twr: Decimal | None
    twr_aa: Decimal | None
    tir_aa: float | None
    cdi: Decimal | None
    ibov: Decimal | None
    ipca: Decimal | None
    risco: a.Risco
    explicacao: list[str]
    meses_sem_cotacao: int


def analise(
    sessao: Session,
    investidor_ids: Sequence[int] | None,
    inicio: date | None,
    fim: date | None,
    classe: str | None = None,
    mercados: str | None = None,
    classes: str | None = None,
    ativos: str | None = None,
) -> AnalisePeriodo | None:
    hoje = date.today()
    dados, serie, bench, _ = _calcular(sessao, investidor_ids, hoje, classe, mercados, classes, ativos)
    indices = [
        i for i, m in enumerate(serie) if (not inicio or m.data >= inicio) and (not fim or m.data <= fim)
    ]
    if not indices:
        return None
    primeiro, ultimo = indices[0], indices[-1]
    janela = serie[primeiro : ultimo + 1]
    referencias = bench[primeiro : ultimo + 1]
    anteriores = [serie[i - 1].mercado if i else ZERO for i in indices]
    bases = [ant + max(m.fluxo, ZERO) for ant, m in zip(anteriores, janela, strict=True)]

    inicio_conta = r.fim_do_mes(janela[0].data.replace(day=1) - timedelta(days=1))
    renda = [(d, v, False) for _, _, d, v in dados.proventos] + [(d, v, True) for _, _, d, v in dados.alugueis]
    conta = a.conta_periodo(dados.movimentos, renda, inicio_conta, janela[-1].data, anteriores[0], janela[-1].mercado)
    tir = a.tir_periodo(dados.movimentos, [(d, v) for d, v, _ in renda], conta, min(janela[-1].data, hoje))

    twr = r.acumular(m.twr for m in janela)[-1]
    acumulados = {nome: r.acumular(getattr(b, nome) for b in referencias)[-1] for nome in ("cdi", "ibov", "ipca")}
    risco = a.risco([(m.data, m.twr) for m in janela], [b.cdi for b in referencias])
    twr_aa = a.anualizar(twr, len(janela))
    return AnalisePeriodo(
        meses=len(janela),
        conta=conta,
        twr=twr,
        twr_aa=twr_aa,
        tir_aa=tir,
        cdi=acumulados["cdi"],
        ibov=acumulados["ibov"],
        ipca=acumulados["ipca"],
        risco=risco,
        explicacao=a.explicar(conta, janela, bases, twr, twr_aa, tir, acumulados["cdi"], acumulados["ibov"], risco),
        meses_sem_cotacao=sum(1 for m in janela if m.sem_cotacao),
    )


# ---------- métricas por posição ----------

@dataclass
class MetricasPosicao:
    proventos_12m: Decimal
    aluguel_12m: Decimal
    yoc_12m: Decimal | None
    tir_aa: float | None


def metricas_posicoes(
    sessao: Session, investidor_ids: Sequence[int] | None, valores: dict[tuple[int | None, int], tuple[Decimal, Decimal | None]]
) -> dict[tuple[int | None, int], MetricasPosicao]:
    """`valores`: chave (investidor ou None se consolidado, ativo) -> (capital investido, valor de mercado)."""
    dados = r.carregar_dados(sessao, investidor_ids)
    consolidado = any(inv is None for inv, _ in valores)
    chave = (lambda inv, ativo: (None, ativo)) if consolidado else (lambda inv, ativo: (inv, ativo))

    movs: dict[tuple, list] = {}
    for m in dados.movimentos:
        movs.setdefault(chave(m.investidor_id, m.ativo_id), []).append(m)
    provs: dict[tuple, list[tuple[date, Decimal]]] = {}
    for inv, ativo, d, v in dados.proventos:
        provs.setdefault(chave(inv, ativo), []).append((d, v))
    alugueis: dict[tuple, list[tuple[date, Decimal]]] = {}
    for inv, ativo, d, v in dados.alugueis:
        alugueis.setdefault(chave(inv, ativo), []).append((d, v))

    hoje = date.today()
    corte = hoje - timedelta(days=365)
    resultado = {}
    for k, (custo, mercado) in valores.items():
        p12 = sum((v for d, v in provs.get(k, []) if d > corte), ZERO)
        a12 = sum((v for d, v in alugueis.get(k, []) if d > corte), ZERO)
        taxa = r.tir(movs.get(k, []), provs.get(k, []) + alugueis.get(k, []), mercado, hoje) if mercado is not None else None
        resultado[k] = MetricasPosicao(p12, a12, p12 / custo if custo else None, taxa)
    return resultado


# ---------- matriz de proventos ----------

@dataclass
class Matriz:
    titulo_linhas: str
    linhas: list[str]
    valores: list[list[Decimal]]


def matriz_proventos(
    sessao: Session,
    investidor_ids: Sequence[int] | None,
    ano: int | None,
    classe: str | None = None,
    mercados: str | None = None,
    classes: str | None = None,
    ativos: str | None = None,
    agrupar: str | None = None,
) -> Matriz:
    """Colunas = meses; valores líquidos em BRL. Agrupamentos incluem classe/ano e mercado/ano."""
    liquido = func.sum((Provento.valor - Provento.irrf - Provento.taxas) * Provento.cambio)
    mes = extract("month", Provento.data_pagamento)
    if agrupar:
        ano_pagamento = extract("year", Provento.data_pagamento)
        consulta = (
            select(Provento.ativo_id, ano_pagamento, mes, liquido)
            .join(Ativo, Ativo.id == Provento.ativo_id)
            .where(Provento.evento != "ALUGUEL")
        )
        if ano:
            consulta = consulta.where(ano_pagamento == ano)
        ids_ativos = ids_filtrados(sessao, mercados, ",".join(filter(None, (classes, classe))), ativos)
        if ids_ativos is not None:
            consulta = consulta.where(Provento.ativo_id.in_(ids_ativos))
        if investidor_ids:
            consulta = consulta.where(Provento.investidor_id.in_(investidor_ids))

        linhas_agrupadas = {}
        dados = list(sessao.execute(consulta.group_by(Provento.ativo_id, ano_pagamento, mes)))
        ativos_por_id = (
            {ativo.id: ativo for ativo in sessao.scalars(select(Ativo).where(Ativo.id.in_({r.ativo_id for r in dados})))}
            if dados
            else {}
        )
        for ativo_id, ano_linha, mes_linha, valor in dados:
            ativo = ativos_por_id[ativo_id]
            if agrupar == "classe":
                grupo = ativo.classe
            else:
                grupo = {"BRASIL": "Brasil", "EUA": "EUA", "CRIPTO": "Cripto"}.get(
                    classificar_mercado(ativo) or "", "Não classificado"
                )
            chave = (grupo, int(ano_linha))
            valores = linhas_agrupadas.setdefault(chave, [ZERO] * 12)
            valores[int(mes_linha) - 1] += Decimal(str(valor or 0))
        chaves = sorted(linhas_agrupadas, key=lambda chave: (chave[0].casefold(), chave[1]))
        titulo = "Classe / Ano" if agrupar == "classe" else "Mercado / Ano"
        linhas = [f"{grupo} · {ano_linha}" for grupo, ano_linha in chaves]
        return Matriz(titulo, linhas, [linhas_agrupadas[chave] for chave in chaves])

    if ano:
        rotulo = Ativo.ticker
        consulta = (
            select(rotulo, mes, liquido)
            .join(Ativo, Ativo.id == Provento.ativo_id)
            .where(extract("year", Provento.data_pagamento) == ano, Provento.evento != "ALUGUEL")
        )
    else:
        rotulo = extract("year", Provento.data_pagamento)
        consulta = select(rotulo, mes, liquido).where(Provento.evento != "ALUGUEL")
    classes_filtro = ",".join(filter(None, (classes, classe)))
    ativo_ids = ids_filtrados(sessao, mercados, classes_filtro, ativos)
    if ativo_ids is not None:
        if not ano:
            consulta = consulta.join(Ativo, Ativo.id == Provento.ativo_id)
        consulta = consulta.where(Provento.ativo_id.in_(ativo_ids))
    if investidor_ids:
        consulta = consulta.where(Provento.investidor_id.in_(investidor_ids))

    tabela: dict[str, list[Decimal]] = {}
    for linha, m, v in sessao.execute(consulta.group_by(rotulo, mes)):
        tabela.setdefault(str(linha), [ZERO] * 12)[int(m) - 1] = Decimal(str(v or 0))
    linhas = sorted(tabela, key=lambda k: -sum(tabela[k])) if ano else sorted(tabela)
    return Matriz("Ativo" if ano else "Ano", linhas, [tabela[k] for k in linhas])
