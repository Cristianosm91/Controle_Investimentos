"""Calculadora do preço médio (memória de cálculo) e posições encerradas."""

from datetime import date
from decimal import Decimal as D

import pytest

from app.services import memoria_pm
from app.services.posicao import Movimento, calcular_posicoes, consolidar


def _mov(investidor, dia, evento, quantidade, preco, ordem):
    return Movimento(investidor, 1, dia, evento, D(quantidade), D(preco), ordem=ordem)


def test_passo_a_passo_com_bonificacao_e_venda():
    passos = memoria_pm.calcular([
        _mov(1, date(2025, 1, 2), "C", 100, 10, 1),
        _mov(1, date(2025, 2, 3), "BONIFICACAO", 10, 5, 2),
        _mov(1, date(2025, 3, 3), "V", -30, 12, 3),
    ])
    compra, bonificacao, venda = passos
    assert (compra.quantidade, compra.custo, compra.preco_medio_depois) == (D(100), D(1000), D(10))
    # Bonificação entra pelo custo atribuído: 1.050 / 110 cotas.
    assert bonificacao.custo == D(50) and bonificacao.preco_medio_depois == D(1050) / D(110)
    # A venda tira cotas pelo PM do dia e não muda o PM.
    pm = D(1050) / D(110)
    assert venda.quantidade == D(-30) and venda.custo == -(pm * 30)
    assert venda.lucro_realizado == 30 * D(12) - pm * 30
    assert venda.preco_medio_depois == pytest.approx(pm)


def test_varios_investidores_batem_com_a_posicao_consolidada():
    movimentos = [
        _mov(1, date(2025, 1, 2), "C", 100, 10, 1),
        _mov(2, date(2025, 1, 3), "C", 100, 20, 2),
        _mov(1, date(2025, 2, 3), "V", -50, 30, 3),
    ]
    ultimo = memoria_pm.calcular(movimentos)[-1]
    # Cada venda sai pelo PM do próprio investidor (10), não pelo PM conjunto (15): 500 + 2.000.
    assert (ultimo.quantidade_depois, ultimo.custo_depois) == (D(150), D(2500))
    consolidada = consolidar(calcular_posicoes(movimentos).values())[1]
    assert ultimo.preco_medio_depois == consolidada.preco_medio


def test_daytrade_nao_muda_a_posicao():
    passos = memoria_pm.calcular([
        _mov(1, date(2025, 1, 2), "C", 100, 10, 1),
        Movimento(1, 1, date(2025, 1, 3), "C", D(10), D(11), daytrade=True, ordem=2),
        Movimento(1, 1, date(2025, 1, 3), "V", D(-10), D(12), daytrade=True, ordem=3),
    ])
    assert [p.quantidade for p in passos[1:]] == [0, 0]
    assert passos[-1].lucro_realizado == D(10)
    assert passos[-1].preco_medio_depois == D(10)


@pytest.fixture
def ativo_com_operacoes(cliente):
    inv = cliente.post("/api/investidores", json={"nome": "Ana"}).json()["id"]
    outro = cliente.post("/api/investidores", json={"nome": "Bia"}).json()["id"]
    ativo = cliente.post("/api/ativos", json={"ticker": "ABCD3"}).json()["id"]
    for investidor, dia, evento, qtd, preco in (
        (inv, "2025-01-02", "C", 100, 10), (outro, "2025-01-03", "C", 100, 20), (inv, "2025-02-03", "V", -50, 30),
    ):
        cliente.post("/api/operacoes", json={
            "investidor_id": investidor, "ativo_id": ativo, "data": dia, "evento": evento,
            "quantidade": qtd, "preco": preco,
        })
    return {"ativo": ativo, "inv": inv, "outro": outro}


def test_api_memoria_bate_com_o_portfolio(cliente, ativo_com_operacoes):
    ativo = ativo_com_operacoes["ativo"]
    memoria = cliente.get(f"/api/posicoes/{ativo}/preco-medio").json()
    (posicao,) = cliente.get("/api/posicoes").json()
    assert memoria["preco_medio"] == pytest.approx(posicao["preco_medio"])
    assert memoria["investidores"] == 2 and len(memoria["passos"]) == 3

    so_ana = cliente.get(f"/api/posicoes/{ativo}/preco-medio", params={"investidor_id": ativo_com_operacoes["inv"]})
    assert so_ana.json()["preco_medio"] == pytest.approx(10)
    fora_do_filtro = cliente.get(
        f"/api/posicoes/{ativo}/preco-medio",
        params={"investidor_id": ativo_com_operacoes["inv"], "investidores": str(ativo_com_operacoes["outro"])},
    )
    assert fora_do_filtro.status_code == 422
    assert cliente.get("/api/posicoes/999/preco-medio").status_code == 404


def test_posicao_encerrada_traz_data_de_encerramento(cliente, ativo_com_operacoes):
    cliente.post("/api/operacoes", json={
        "investidor_id": ativo_com_operacoes["inv"], "ativo_id": ativo_com_operacoes["ativo"], "data": "2025-03-10",
        "evento": "V", "quantidade": -50, "preco": 31,
    })
    params = {"agrupar": "investidor", "somente_abertas": "false"}
    por_investidor = {p["investidor_id"]: p for p in cliente.get("/api/posicoes", params=params).json()}
    encerrada, aberta = por_investidor[ativo_com_operacoes["inv"]], por_investidor[ativo_com_operacoes["outro"]]
    assert encerrada["quantidade"] == 0 and encerrada["data_encerramento"] == "2025-03-10"
    assert encerrada["lucro_realizado"] == pytest.approx(50 * 20 + 50 * 21)
    assert aberta["data_encerramento"] is None
