"""Detecção assistida de desdobramentos e grupamentos (Yahoo Finance + anomalias COTAHIST).

Somente leitura: gera sugestões e prévias de quantidade/PM sem alterar lançamentos automaticamente.
"""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import ROUND_HALF_UP, Decimal
from itertools import pairwise

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Ativo, Cotacao, Operacao
from ..providers.base import AtivoRef
from ..providers.yahoo import ProvedorYahoo

_EVENTOS_SPLIT = {"DESDOBRAMENTO", "GRUPAMENTO"}
_JANELA_DIAS_DUPLICATA = 5


@dataclass
class CandidatoEvento:
    ativo_id: int
    ticker: str
    mercado: str | None
    data: date
    tipo: str  # desdobramento | grupamento
    fator: Decimal
    fonte: str  # yahoo | cotahist
    detalhe: str


@dataclass
class PreviewEvento:
    ativo_id: int
    ticker: str
    data: date
    tipo: str
    fator: Decimal
    quantidade_antes: Decimal
    quantidade_depois: Decimal
    pm_antes: Decimal
    pm_depois: Decimal


def _ativos_com_operacao(sessao: Session, investidor_ids: Sequence[int] | None) -> dict[int, Ativo]:
    stmt = (
        select(Ativo)
        .join(Operacao, Operacao.ativo_id == Ativo.id)
        .where(Ativo.classe.notin_(["RENDA_FIXA", "TESOURO", "CRIPTO"]))
    )
    if investidor_ids:
        stmt = stmt.where(Operacao.investidor_id.in_(investidor_ids))
    return {ativo.id: ativo for ativo in sessao.scalars(stmt)}


def _splits_ja_lancados(sessao: Session, ativo_ids: set[int]) -> dict[int, list[date]]:
    if not ativo_ids:
        return {}
    stmt = select(Operacao.ativo_id, Operacao.data).where(
        Operacao.ativo_id.in_(ativo_ids),
        Operacao.evento.in_(_EVENTOS_SPLIT),
    )
    por_ativo: dict[int, list[date]] = {}
    for ativo_id, dia in sessao.execute(stmt):
        por_ativo.setdefault(ativo_id, []).append(dia)
    return por_ativo


def _ja_registrado(datas_existentes: Sequence[date], dia: date) -> bool:
    return any(abs((d - dia).days) <= _JANELA_DIAS_DUPLICATA for d in datas_existentes)


def detectar_splits_cotahist(
    sessao: Session,
    investidor_ids: Sequence[int] | None = None,
    limiar: Decimal = Decimal("0.40"),
    inicio: date | None = None,
) -> list[CandidatoEvento]:
    """Detecta saltos ou quedas bruscas de preço diário no histórico local como possíveis splits."""
    ativos = _ativos_com_operacao(sessao, investidor_ids)
    if not ativos:
        return []
    lancados = _splits_ja_lancados(sessao, set(ativos))
    data_min = inicio or (date.today() - timedelta(days=365))

    stmt = (
        select(Cotacao.ativo_id, Cotacao.data, Cotacao.preco)
        .where(Cotacao.ativo_id.in_(ativos), Cotacao.data >= data_min, Cotacao.preco > 0)
        .order_by(Cotacao.ativo_id, Cotacao.data)
    )
    por_ativo: dict[int, list[tuple[date, Decimal]]] = {}
    for ativo_id, dia, preco in sessao.execute(stmt):
        por_ativo.setdefault(ativo_id, []).append((dia, preco))

    limite_queda = Decimal("1") - limiar
    limite_alta = Decimal("1") / limite_queda if limite_queda > 0 else Decimal("2")

    candidatos: list[CandidatoEvento] = []
    for ativo_id, serie in por_ativo.items():
        ativo = ativos[ativo_id]
        existentes = lancados.get(ativo_id, [])
        for (dia_ant, preco_ant), (dia_atual, preco_atual) in pairwise(serie):
            if preco_ant <= 0 or (dia_atual - dia_ant).days > 10:
                continue
            razao = preco_atual / preco_ant
            if razao <= limite_queda:
                fator = (preco_ant / preco_atual).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
                if not _ja_registrado(existentes, dia_atual):
                    candidatos.append(
                        CandidatoEvento(
                            ativo_id=ativo.id,
                            ticker=ativo.ticker,
                            mercado=ativo.mercado,
                            data=dia_atual,
                            tipo="desdobramento",
                            fator=fator,
                            fonte="cotahist",
                            detalhe=(
                                f"Queda brusca de {preco_ant:.2f} para {preco_atual:.2f} "
                                f"(possível desdobramento ~1:{fator})."
                            ),
                        )
                    )
            elif razao >= limite_alta:
                fator = razao.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
                if not _ja_registrado(existentes, dia_atual):
                    candidatos.append(
                        CandidatoEvento(
                            ativo_id=ativo.id,
                            ticker=ativo.ticker,
                            mercado=ativo.mercado,
                            data=dia_atual,
                            tipo="grupamento",
                            fator=fator,
                            fonte="cotahist",
                            detalhe=(
                                f"Alta brusca de {preco_ant:.2f} para {preco_atual:.2f} "
                                f"(possível grupamento ~{fator}:1)."
                            ),
                        )
                    )
    return sorted(candidatos, key=lambda c: c.data, reverse=True)


def detectar_splits_yahoo(
    sessao: Session,
    investidor_ids: Sequence[int] | None = None,
    inicio: date | None = None,
) -> tuple[list[CandidatoEvento], list[str]]:
    """Consulta eventos `Stock Splits` gratuitos no Yahoo Finance para os ativos da carteira."""
    ativos = _ativos_com_operacao(sessao, investidor_ids)
    if not ativos:
        return [], []
    lancados = _splits_ja_lancados(sessao, set(ativos))
    data_min = inicio or (date.today() - timedelta(days=365))

    refs = [AtivoRef(a.ticker, a.mercado, a.moeda) for a in ativos.values()]
    por_ticker = {a.ticker: a for a in ativos.values()}
    provedor = ProvedorYahoo()
    splits_por_ticker = provedor.splits(refs, data_min)

    candidatos: list[CandidatoEvento] = []
    for ticker, lista in splits_por_ticker.items():
        ativo = por_ticker.get(ticker)
        if not ativo:
            continue
        existentes = lancados.get(ativo.id, [])
        for dia, fator in lista:
            if _ja_registrado(existentes, dia):
                continue
            if fator > 1:
                tipo = "desdobramento"
                detalhe = f"Yahoo Finance reportou desdobramento 1:{fator:g} em {dia:%d/%m/%Y}."
                fator_norm = fator
            else:
                tipo = "grupamento"
                fator_inv = (Decimal("1") / fator).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
                detalhe = f"Yahoo Finance reportou grupamento {fator_inv:g}:1 em {dia:%d/%m/%Y}."
                fator_norm = fator_inv
            candidatos.append(
                CandidatoEvento(
                    ativo_id=ativo.id,
                    ticker=ativo.ticker,
                    mercado=ativo.mercado,
                    data=dia,
                    tipo=tipo,
                    fator=fator_norm,
                    fonte="yahoo",
                    detalhe=detalhe,
                )
            )
    return sorted(candidatos, key=lambda c: c.data, reverse=True), provedor.falhas


def preview_evento(
    sessao: Session,
    investidor_id: int,
    ativo_id: int,
    tipo: str,
    data: date,
    fator: Decimal,
) -> PreviewEvento | None:
    """Calcula a prévia de quantidade e preço médio antes e depois de um split/grupamento."""
    ativo = sessao.get(Ativo, ativo_id)
    if not ativo or fator <= 0:
        return None

    ops = sessao.scalars(
        select(Operacao)
        .where(
            Operacao.investidor_id == investidor_id,
            Operacao.ativo_id == ativo_id,
            Operacao.data < data,
        )
        .order_by(Operacao.data, Operacao.id)
    ).all()

    qtd = Decimal(0)
    custo = Decimal(0)
    for op in ops:
        ev = (op.evento or "").upper()
        if ev in {"COMPRA", "BONIFICACAO"}:
            qtd += op.quantidade
            custo += op.quantidade * op.preco * op.cambio + op.taxas * op.cambio
        elif ev == "VENDA" and qtd > 0:
            pm_atual = custo / qtd
            qtd -= op.quantidade
            if qtd < 0:
                qtd = Decimal(0)
            custo = qtd * pm_atual
        elif ev == "DESDOBRAMENTO" and op.quantidade > 0:
            qtd = op.quantidade
        elif ev == "GRUPAMENTO" and op.quantidade > 0:
            qtd = op.quantidade

    pm_antes = (custo / qtd).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP) if qtd > 0 else Decimal(0)
    tipo_norm = tipo.lower()
    if tipo_norm == "desdobramento":
        qtd_depois = (qtd * fator).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
        pm_depois = (pm_antes / fator).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP) if fator > 0 else Decimal(0)
    else:
        qtd_depois = (qtd / fator).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP) if fator > 0 else Decimal(0)
        pm_depois = (pm_antes * fator).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    return PreviewEvento(
        ativo_id=ativo.id,
        ticker=ativo.ticker,
        data=data,
        tipo=tipo_norm,
        fator=fator,
        quantidade_antes=qtd,
        quantidade_depois=qtd_depois,
        pm_antes=pm_antes,
        pm_depois=pm_depois,
    )
