from datetime import date
from decimal import Decimal

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.db import Base
from app.models import Ativo, Cotacao, Investidor, Operacao
from app.services import eventos_corporativos


@pytest.fixture
def sessao():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as sessao:
        yield sessao
    engine.dispose()


def test_detecta_desdobramento_e_grupamento_cotahist(sessao):
    inv = Investidor(nome="Teste", ativo=True)
    ativo = Ativo(ticker="PETR4", nome="Petrobras", classe="ACAO", mercado="BVMF", moeda="BRL")
    sessao.add_all([inv, ativo])
    sessao.flush()

    sessao.add(
        Operacao(
            investidor_id=inv.id,
            ativo_id=ativo.id,
            data=date(2026, 1, 10),
            evento="COMPRA",
            quantidade=Decimal("100"),
            preco=Decimal("40.00"),
            cambio=Decimal("1"),
        )
    )
    sessao.add_all([
        Cotacao(ativo_id=ativo.id, data=date(2026, 2, 2), preco=Decimal("40.00"), fonte="COTAHIST"),
        Cotacao(ativo_id=ativo.id, data=date(2026, 2, 3), preco=Decimal("10.00"), fonte="COTAHIST"),
    ])
    sessao.commit()

    candidatos = eventos_corporativos.detectar_splits_cotahist(sessao, [inv.id], inicio=date(2026, 1, 1))
    assert len(candidatos) == 1
    assert candidatos[0].ticker == "PETR4"
    assert candidatos[0].tipo == "desdobramento"
    assert candidatos[0].fator == Decimal("4.00")

    prev = eventos_corporativos.preview_evento(
        sessao, inv.id, ativo.id, "desdobramento", date(2026, 2, 3), Decimal("4")
    )
    assert prev is not None
    assert prev.quantidade_antes == Decimal("100")
    assert prev.quantidade_depois == Decimal("400.0000")
    assert prev.pm_antes == Decimal("40.00")
    assert prev.pm_depois == Decimal("10.00")


def test_ignora_split_ja_lancado(sessao):
    inv = Investidor(nome="Teste", ativo=True)
    ativo = Ativo(ticker="VALE3", nome="Vale", classe="ACAO", mercado="BVMF", moeda="BRL")
    sessao.add_all([inv, ativo])
    sessao.flush()

    sessao.add_all([
        Operacao(
            investidor_id=inv.id,
            ativo_id=ativo.id,
            data=date(2026, 1, 10),
            evento="COMPRA",
            quantidade=Decimal("50"),
            preco=Decimal("60.00"),
            cambio=Decimal("1"),
        ),
        Operacao(
            investidor_id=inv.id,
            ativo_id=ativo.id,
            data=date(2026, 2, 3),
            evento="DESDOBRAMENTO",
            quantidade=Decimal("100"),
            preco=Decimal("0"),
            cambio=Decimal("1"),
        ),
        Cotacao(ativo_id=ativo.id, data=date(2026, 2, 2), preco=Decimal("60.00"), fonte="COTAHIST"),
        Cotacao(ativo_id=ativo.id, data=date(2026, 2, 3), preco=Decimal("30.00"), fonte="COTAHIST"),
    ])
    sessao.commit()

    candidatos = eventos_corporativos.detectar_splits_cotahist(sessao, [inv.id], inicio=date(2026, 1, 1))
    assert candidatos == []
