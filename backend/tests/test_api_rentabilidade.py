from datetime import date, timedelta

import pytest


@pytest.fixture
def carteira(cliente):
    """Compra há ~2 meses, cotação de hoje e um provento no mês passado."""
    inv = cliente.post("/api/investidores", json={"nome": "Ana"}).json()["id"]
    ativo = cliente.post("/api/ativos", json={"ticker": "ABCD3"}).json()["id"]
    hoje = date.today()
    inicio = (hoje.replace(day=1) - timedelta(days=40)).replace(day=10)
    cliente.post("/api/operacoes", json={
        "investidor_id": inv, "ativo_id": ativo, "data": inicio.isoformat(), "evento": "C", "quantidade": 100, "preco": 10,
    })
    cliente.post("/api/proventos", json={
        "investidor_id": inv, "ativo_id": ativo, "data_pagamento": (inicio + timedelta(days=5)).isoformat(),
        "evento": "DIVIDENDO", "valor": 20,
    })
    return {"investidor": inv, "ativo": ativo, "inicio": inicio}


def test_rentabilidade_mensal_sem_cotacao_usa_custo(cliente, carteira):
    meses = cliente.get("/api/rentabilidade/mensal").json()
    assert len(meses) >= 2
    primeiro = meses[0]
    assert primeiro["investido"] == 1000 and primeiro["mercado"] == 1000
    assert primeiro["sem_cotacao"] == 1
    assert primeiro["proventos"] == 20
    assert primeiro["retorno_simples"] == pytest.approx(20 / 980)
    assert primeiro["tir_am"] is not None
    assert primeiro["ibov"] is None  # sem índices carregados


def test_tir_mensal_equivale_a_tir_anualizada_do_mes(cliente):
    investidor = cliente.post("/api/investidores", json={"nome": "Conta sintética"}).json()["id"]
    ativo = cliente.post("/api/ativos", json={"ticker": "TEST3"}).json()["id"]
    cliente.post("/api/operacoes", json={
        "investidor_id": investidor,
        "ativo_id": ativo,
        "data": "2025-03-10",
        "evento": "C",
        "quantidade": 100,
        "preco": 10,
    })
    cliente.post("/api/proventos", json={
        "investidor_id": investidor,
        "ativo_id": ativo,
        "data_pagamento": "2025-03-15",
        "evento": "DIVIDENDO",
        "valor": 20,
    })

    mes = next(m for m in cliente.get("/api/rentabilidade/mensal").json() if m["data"] == "2025-03-31")

    assert mes["retorno_simples"] == pytest.approx(20 / 980)
    assert mes["tir_am"] == pytest.approx(0.0295488564)


def test_resumo(cliente, carteira):
    r = cliente.get("/api/rentabilidade/resumo").json()
    assert r["investido"] == 1000
    assert r["proventos_total"] == 20
    assert {j["nome"] for j in r["janelas"]} >= {"Mês", "Ano", "12 meses", "Desde o início"}


def test_resumo_separa_aluguel_btc_e_filtra_por_classe(cliente, carteira):
    fii = cliente.post("/api/ativos", json={"ticker": "HGLG11", "classe": "FII"}).json()["id"]
    cliente.post("/api/operacoes", json={
        "investidor_id": carteira["investidor"], "ativo_id": fii, "data": carteira["inicio"].isoformat(),
        "evento": "C", "quantidade": 10, "preco": 50,
    })
    cliente.post("/api/proventos", json={
        "investidor_id": carteira["investidor"], "ativo_id": fii,
        "data_pagamento": (carteira["inicio"] + timedelta(days=5)).isoformat(),
        "evento": "ALUGUEL", "valor": 100, "taxas": 10, "irrf": 5,
    })
    assert cliente.get("/api/proventos").json()["total"] == 1
    assert cliente.get("/api/proventos", params={"evento": "ALUGUEL"}).json()["total"] == 1

    r = cliente.get("/api/rentabilidade/resumo", params={"classe": "FII"}).json()
    assert r["investido"] == 500
    assert r["proventos_total"] == 0
    assert r["aluguel_total"] == 85
    mensal = cliente.get("/api/rentabilidade/mensal", params={"classe": "FII"}).json()
    assert mensal[-1]["investido"] == 500
    mes_aluguel = next(mes for mes in mensal if mes["aluguel"] == 85)
    assert mes_aluguel["proventos"] == 0 and mes_aluguel["fluxo"] == 415
    posicao = next(p for p in cliente.get("/api/posicoes").json() if p["ticker"] == "HGLG11")
    assert posicao["proventos"] == 0 and posicao["aluguel"] == 85
    matriz = cliente.get("/api/proventos/matriz", params={"ano": carteira["inicio"].year, "classe": "FII"}).json()
    assert matriz["total"] == 0


def test_resumo_vazio(cliente):
    r = cliente.get("/api/rentabilidade/resumo").json()
    assert r["patrimonio"] == 0 and r["janelas"] == []


def test_matriz_de_proventos(cliente, carteira):
    ano = carteira["inicio"].year
    por_ano = cliente.get("/api/proventos/matriz").json()
    assert por_ano["titulo_linhas"] == "Ano" and por_ano["linhas"] == [str(ano)]
    assert por_ano["total"] == 20

    por_ativo = cliente.get("/api/proventos/matriz", params={"ano": ano}).json()
    assert por_ativo["linhas"] == ["ABCD3"]
    mes = (carteira["inicio"] + timedelta(days=5)).month
    assert por_ativo["valores"][0][mes - 1] == 20


def test_matriz_e_agenda_filtradas_por_classe(cliente, carteira):
    fii = cliente.post("/api/ativos", json={"ticker": "HGLG11", "classe": "FII"}).json()["id"]
    hoje = date.today()
    cliente.post("/api/proventos", json={
        "investidor_id": carteira["investidor"], "ativo_id": fii, "data_pagamento": hoje.isoformat(),
        "evento": "DIVIDENDO", "valor": 10,
    })
    cliente.post("/api/proventos", json={
        "investidor_id": carteira["investidor"], "ativo_id": fii,
        "data_pagamento": (hoje + timedelta(days=30)).isoformat(),
        "evento": "DIVIDENDO", "valor": 15,
    })

    matriz = cliente.get("/api/proventos/matriz", params={"ano": hoje.year, "classe": "FII"}).json()
    assert matriz["linhas"] == ["HGLG11"]
    agenda = cliente.get("/api/proventos/agenda", params={"classe": "FII"}).json()
    assert [item["ticker"] for item in agenda["a_receber"]] == ["HGLG11"]


def test_posicoes_trazem_yoc_e_tir(cliente, carteira):
    hoje = date.today()
    cliente.post("/api/proventos", json={
        "investidor_id": carteira["investidor"], "ativo_id": carteira["ativo"],
        "data_pagamento": (hoje - timedelta(days=10)).isoformat(),
        "evento": "ALUGUEL", "valor": 15, "taxas": 3, "irrf": 2,
    })
    cliente.post("/api/proventos", json={
        "investidor_id": carteira["investidor"], "ativo_id": carteira["ativo"],
        "data_pagamento": (hoje - timedelta(days=366)).isoformat(),
        "evento": "ALUGUEL", "valor": 25,
    })
    (p,) = cliente.get("/api/posicoes").json()
    assert p["proventos_12m"] == 20
    assert p["yoc_12m"] == pytest.approx(0.02)
    assert p["aluguel"] == 35
    assert p["aluguel_12m"] == 10
    assert p["tir_aa"] is None  # sem cotação não há valor final


def test_analise_conta_do_dinheiro_desde_o_inicio(cliente, carteira):
    r = cliente.get("/api/rentabilidade/analise").json()
    conta = r["conta"]
    # Sem cotação, o patrimônio é o custo (1.000); compras 1.000; provento 20.
    assert (conta["patrimonio_inicial"], conta["patrimonio_final"], conta["compras"]) == (0, 1000, 1000)
    assert conta["proventos"] == 20 and conta["resultado"] == 20
    assert conta["aporte_liquido"] == 980
    assert conta["retorno_simples"] == pytest.approx(20 / 980)
    assert r["meses"] >= 2 and r["meses_sem_cotacao"] == r["meses"]
    assert r["twr_aa"] is None  # menos de 12 meses não é anualizado
    assert r["risco"]["meses"] == r["meses"]
    assert any("sem cotação histórica" in linha for linha in r["explicacao"])


def test_analise_de_periodo_sem_meses_retorna_nulo(cliente, carteira):
    assert cliente.get("/api/rentabilidade/analise", params={"inicio": "2100-01-01"}).json() is None
    assert cliente.get("/api/rentabilidade/analise").status_code == 200
