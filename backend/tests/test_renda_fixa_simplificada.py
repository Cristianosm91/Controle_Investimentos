"""Renda fixa simplificada: Tesouro pelo PU oficial, aplicação em um passo, resgate com prévia editável,
conferência de quantidades, pendências, saldos em lote e Tesouro no extrato da B3."""

import io
from datetime import date, timedelta
from decimal import Decimal as D

import pytest
from openpyxl import Workbook

from app.services import tesouro

IPCA = "Tesouro IPCA+"
VENC_IPCA = "2035-05-15"
CABECALHO = (
    "Tipo Titulo;Data Vencimento;Data Base;Taxa Compra Manha;Taxa Venda Manha;PU Compra Manha;PU Venda Manha;PU Base Manha"
)


def gravar_catalogo(*linhas: str) -> None:
    caminho = tesouro.caminho_cache()
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_bytes("\n".join([CABECALHO, *linhas]).encode("latin-1"))
    tesouro.limpar_cache()


@pytest.fixture
def catalogo_ipca():
    gravar_catalogo(
        f"{IPCA};15/05/2035;02/01/2025;7,50;7,62;2000,00;1990,00;1990,00",
        f"{IPCA};15/05/2035;02/06/2025;7,00;7,12;2100,00;2090,00;2090,00",
        "Tesouro Selic;01/03/2025;02/01/2025;0,10;0,11;15000,00;14990,00;14990,00",
    )


@pytest.fixture
def inv(cliente):
    return cliente.post("/api/investidores", json={"nome": "Ana"}).json()["id"]


def aplicar(cliente, inv, **campos):
    r = cliente.post("/api/renda-fixa/aplicacoes", json={"investidor_id": inv, **campos})
    assert r.status_code == 201, r.text
    return r.json()


def item_rf(cliente, ativo_id):
    return next(i for i in cliente.get("/api/renda-fixa").json()["itens"] if i["ativo_id"] == ativo_id)


def test_tesouro_usa_pu_oficial_e_aceita_quantidade_editada(cliente, inv, catalogo_ipca):
    catalogo = cliente.get("/api/renda-fixa/tesouro/titulos").json()
    assert catalogo["data_base"] == "2025-06-02"
    assert [t["codigo"] for t in catalogo["titulos"]] == ["TD-IPCA-2035"]  # vencido some da lista
    preco = cliente.get("/api/renda-fixa/tesouro/preco", params={"tipo": IPCA, "vencimento": VENC_IPCA, "data": "2025-01-04"})
    assert preco.json()["data"] == "2025-01-02"  # fim de semana: dia útil anterior
    assert (preco.json()["pu_compra"], preco.json()["taxa_compra"]) == (2000, 0.075)

    # R$ 1.040 ÷ PU 2.000 = 0,52 título; o usuário conferiu o extrato e corrigiu para 0,51.
    titulo = {"tipo": IPCA, "vencimento": VENC_IPCA}
    criado = aplicar(cliente, inv, data="2025-01-02", quantidade=0.51, preco=2000, tesouro=titulo)
    ativo = criado["ativo"]
    assert (ativo["ticker"], ativo["tesouro_tipo"], ativo["liquidez_diaria"]) == ("TD-IPCA-2035", IPCA, True)
    assert criado["operacao"]["quantidade"] == 0.51

    item = item_rf(cliente, ativo["id"])
    assert item["preco_unitario"] == 2090 and item["bruto"] == pytest.approx(0.51 * 2090)
    assert item["descricao"] == "Tesouro Direto · PU oficial"
    cota = lambda evento: cliente.get(f"/api/ativos/{ativo['id']}/cota", params={"data": "2025-01-02", "evento": evento})  # noqa: E731
    assert (cota("C").json()["cota"], cota("V").json()["cota"]) == (2000, 1990)
    assert cliente.post(f"/api/ativos/{ativo['id']}/saldo", json={"data": "2025-06-02", "saldo": 999}).status_code == 422

    outra = aplicar(cliente, inv, data="2025-06-02", quantidade=0.1, preco=2100, tesouro=titulo)
    assert outra["ativo"]["id"] == ativo["id"]


def test_resgate_com_previa_editavel(cliente, inv):
    inicio = date.today() - timedelta(days=400)
    novo = {"tipo": "CDB", "emissor": "Banco X", "indexador": "PRE", "taxa_aa": 0.10, "liquidez_diaria": False,
            "data_vencimento": (date.today() + timedelta(days=365)).isoformat()}
    assert cliente.post("/api/renda-fixa/aplicacoes", json={
        "investidor_id": inv, "data": inicio.isoformat(), "quantidade": 1000, "preco": 1.1, "novo": novo,
    }).status_code == 422  # título novo começa com cota 1
    ativo = aplicar(cliente, inv, data=inicio.isoformat(), quantidade=1000, preco=1, novo=novo)["ativo"]
    assert ativo["ticker"] == f"CDB-BANCOX-{date.today() + timedelta(days=365):%m%y}" and ativo["data_base"] == inicio.isoformat()

    def previa(**campos):
        return cliente.post("/api/renda-fixa/resgates/previa", json={
            "investidor_id": inv, "ativo_id": ativo["id"], "data": date.today().isoformat(), **campos,
        })

    cota = 1.1 ** (400 / 365)
    total = previa().json()
    assert total["quantidade"] == 1000 and total["bruto"] == pytest.approx(1000 * cota, abs=0.01)
    assert total["ir"] == pytest.approx((1000 * cota - 1000) * 0.175, abs=0.01)  # 400 dias: 17,5%
    assert total["liquido"] == pytest.approx(total["bruto"] - total["ir"], abs=0.01)
    assert any("liquidez diária" in aviso for aviso in total["avisos"])
    assert previa(valor_bruto=500).json()["quantidade"] == pytest.approx(500 / cota, abs=1e-6)
    assert previa(quantidade=2000).status_code == 422

    r = cliente.post("/api/renda-fixa/resgates", json={
        "investidor_id": inv, "ativo_id": ativo["id"], "data": date.today().isoformat(), "quantidade": 400,
        "preco": total["preco"], "ir": 12.34, "iof": 0, "taxas": 1.5,
    })
    assert r.status_code == 201, r.text
    assert (r.json()["evento"], r.json()["quantidade"], r.json()["irrf"], r.json()["taxas"]) == ("V", -400, 12.34, 1.5)
    assert item_rf(cliente, ativo["id"])["quantidade"] == 600


def test_resgate_parcial_preserva_o_custo_de_cada_aplicacao(cliente, inv):
    titulo = {"tipo": "Tesouro Selic", "vencimento": "2031-03-01"}
    ativo = aplicar(cliente, inv, data="2025-01-02", quantidade=1, preco=100, tesouro=titulo)["ativo"]
    aplicar(cliente, inv, data="2025-02-03", quantidade=1, preco=200, tesouro=titulo)
    assert cliente.post("/api/renda-fixa/resgates", json={
        "investidor_id": inv, "ativo_id": ativo["id"], "data": "2025-03-03", "quantidade": 1, "preco": 210,
    }).status_code == 201
    previa = cliente.post("/api/renda-fixa/resgates/previa", json={
        "investidor_id": inv, "ativo_id": ativo["id"], "data": "2025-04-01", "preco": 250,
    }).json()
    # A 1ª aplicação saiu no resgate (PEPS): sobra a de R$ 200, não o custo médio de R$ 150.
    assert [(lote["data"], lote["custo"]) for lote in previa["lotes"]] == [("2025-02-03", 200)]
    assert previa["ir"] == pytest.approx(50 * 0.225, abs=0.01)


def test_tesouro_sem_preco_oficial_usa_o_pu_conferido_na_aplicacao(cliente, inv):
    ativo = aplicar(cliente, inv, data="2025-01-02", quantidade=0.5, preco=2000,
                    tesouro={"tipo": IPCA, "vencimento": VENC_IPCA})["ativo"]
    assert item_rf(cliente, ativo["id"])["preco_unitario"] == 2000  # nunca a cota 1 de um CDB
    assert cliente.get(f"/api/ativos/{ativo['id']}/cota", params={"data": "2025-02-03", "evento": "C"}).json()["cota"] == 2000
    previa = cliente.post("/api/renda-fixa/resgates/previa", json={
        "investidor_id": inv, "ativo_id": ativo["id"], "data": "2025-02-03",
    }).json()
    assert (previa["preco"], previa["bruto"]) == (2000, 1000)


def test_conferencia_corrige_fracoes_sem_deixar_posicao_negativa(cliente, inv):
    ativo = aplicar(cliente, inv, data="2025-01-02", quantidade=1, preco=100,
                    tesouro={"tipo": "Tesouro Selic", "vencimento": "2031-03-01"})["ativo"]
    assert cliente.post("/api/renda-fixa/resgates", json={
        "investidor_id": inv, "ativo_id": ativo["id"], "data": "2025-02-03", "quantidade": 0.5, "preco": 101,
    }).status_code == 201
    ops = {o["evento"]: o for o in cliente.get("/api/operacoes", params={"investidores": inv}).json()["itens"]}

    negativa = cliente.post("/api/renda-fixa/conferencia", json={"ajustes": [
        {"operacao_id": ops["C"]["id"], "quantidade": 0.4, "preco": 100},
    ]})
    assert negativa.status_code == 422 and "negativa" in negativa.json()["detail"]
    r = cliente.post("/api/renda-fixa/conferencia", json={"ajustes": [
        {"operacao_id": ops["C"]["id"], "quantidade": 0.55, "preco": 100},
        {"operacao_id": ops["V"]["id"], "quantidade": 0.5, "preco": 102},
    ]})
    assert r.status_code == 200, r.text
    assert {(o["evento"], o["quantidade"], o["preco"]) for o in r.json()} == {("C", 0.55, 100), ("V", -0.5, 102)}
    assert item_rf(cliente, ativo["id"])["quantidade"] == pytest.approx(0.05)


def test_pendencias_de_juros_semestrais_e_vencimento(cliente, inv):
    ativo = aplicar(cliente, inv, data="2025-03-03", quantidade=2, preco=950,
                    tesouro={"tipo": "Tesouro Prefixado com Juros Semestrais", "vencimento": "2026-01-01"})["ativo"]

    def pendencias():
        return [(p["tipo"], p["data"]) for p in cliente.get("/api/renda-fixa/pendencias").json()]

    lista = cliente.get("/api/renda-fixa/pendencias").json()
    assert pendencias() == [("CUPOM", "2025-07-01"), ("CUPOM", "2026-01-01"), ("VENCIMENTO", "2026-01-01")]
    cupom, _, vencimento = lista
    assert (cupom["valor_sugerido"], cupom["ir_sugerido"]) == (97.62, 21.96)  # 2 x 48,808848; 120 dias: 22,5%
    assert (vencimento["preco_sugerido"], vencimento["valor_sugerido"]) == (1000, 2000)

    assert cliente.post("/api/proventos", json={
        "investidor_id": inv, "ativo_id": ativo["id"], "data_pagamento": "2025-07-02", "evento": "JUROS_RF",
        "valor": 97.62, "irrf": 21.96,
    }).status_code == 201
    assert cliente.post("/api/renda-fixa/resgates", json={
        "investidor_id": inv, "ativo_id": ativo["id"], "data": "2026-01-01", "quantidade": 2, "preco": 1000,
    }).status_code == 201
    assert pendencias() == [("CUPOM", "2026-01-01")]


def test_saldos_em_lote_gravam_tudo_ou_nada(cliente, inv):
    prev = aplicar(cliente, inv, data="2025-01-02", quantidade=1000, preco=1, novo={"tipo": "PREV", "emissor": "Seg"})["ativo"]
    poup = aplicar(cliente, inv, data="2025-01-02", quantidade=500, preco=1,
                   novo={"tipo": "Poupança", "isento_ir": True, "liquidez_diaria": True})["ativo"]
    td = aplicar(cliente, inv, data="2025-01-02", quantidade=1, preco=100,
                 tesouro={"tipo": "Tesouro Selic", "vencimento": "2031-03-01"})["ativo"]
    saldos = {s["ativo_id"]: s for s in cliente.get("/api/renda-fixa/saldos").json()}
    assert set(saldos) == {prev["id"], poup["id"]} and saldos[prev["id"]]["saldo"] == 1000  # Tesouro fica de fora

    hoje = date.today().isoformat()
    falha = cliente.post("/api/renda-fixa/saldos", json={"data": hoje, "itens": [
        {"ativo_id": prev["id"], "saldo": 1100}, {"ativo_id": td["id"], "saldo": 120},
    ]})
    assert falha.status_code == 422 and td["ticker"] in falha.json()["detail"]
    assert {s["ativo_id"]: s["saldo"] for s in cliente.get("/api/renda-fixa/saldos").json()}[prev["id"]] == 1000

    ok = cliente.post("/api/renda-fixa/saldos", json={"data": hoje, "itens": [
        {"ativo_id": prev["id"], "saldo": 1100}, {"ativo_id": poup["id"], "saldo": 505.5},
    ]})
    assert ok.status_code == 200, ok.text
    assert {s["ativo_id"]: (s["saldo"], s["ultima_atualizacao"]) for s in ok.json()} == {
        prev["id"]: (1100, hoje), poup["id"]: (505.5, hoje),
    }


def _movimentacao(*linhas) -> bytes:
    livro = Workbook()
    planilha = livro.active
    planilha.append(["Entrada/Saída", "Data", "Movimentação", "Produto", "Instituição", "Quantidade",
                     "Preço unitário", "Valor da Operação"])
    for linha in linhas:
        planilha.append(linha)
    saida = io.BytesIO()
    livro.save(saida)
    return saida.getvalue()


def test_extrato_b3_importa_tesouro_pelo_catalogo(cliente, inv, catalogo_ipca):
    xp = "XP INVESTIMENTOS CCTVM S/A"
    arquivo = _movimentacao(
        ["Credito", "02/01/2025", "Compra", "Tesouro IPCA+ 2035", xp, 0.52, 2000, 1040],
        ["Debito", "02/06/2025", "Venda", "Tesouro IPCA+ 2035", xp, 0.2, 2090, 418],
        ["Credito", "02/06/2025", "Compra", "Tesouro Inexistente 2035", xp, 1, 1, 1],
    )

    def enviar(rota):
        return cliente.post(f"/api/extratos/b3/{rota}", params={"investidor_id": inv}, content=arquivo,
                            headers={"content-type": "application/octet-stream"}).json()

    previa = enviar("previa")
    linhas = {lin["numero"]: lin for lin in previa["linhas"]}
    compra = linhas[2]
    assert (compra["evento"], compra["ticker"], compra["quantidade"], compra["preco"]) == ("C", "TD-IPCA-2035", 0.52, 2000)
    assert (linhas[3]["evento"], linhas[3]["quantidade"]) == ("V", -0.2)
    assert linhas[4]["status"] == "ignorado"
    assert previa["ativos_novos"] == {"TD-IPCA-2035": "R.FIXA"}

    assert enviar("importar")["operacoes"] == 2
    ativo = next(a for a in cliente.get("/api/ativos").json() if a["ticker"] == "TD-IPCA-2035")
    assert (ativo["tesouro_tipo"], ativo["data_vencimento"]) == (IPCA, VENC_IPCA)
    assert item_rf(cliente, ativo["id"])["bruto"] == pytest.approx(0.32 * 2090)
    assert {lin["status"] for lin in enviar("previa")["linhas"] if lin["numero"] in (2, 3)} == {"duplicado"}

    # Renomear o título não pode fazer a reimportação do mesmo extrato duplicar os lançamentos.
    renomeado = {k: ativo[k] for k in ("nome", "classe", "moeda", "tesouro_tipo", "data_vencimento", "liquidez_diaria")}
    r = cliente.put(f"/api/ativos/{ativo['id']}", json={
        **renomeado, "ticker": "MEU-IPCA35", "mercado": None, "cotacao_automatica": False,
    })
    assert r.status_code == 200, r.text
    linhas = {lin["numero"]: lin for lin in enviar("previa")["linhas"]}
    assert {linhas[n]["status"] for n in (2, 3)} == {"duplicado"} and linhas[2]["ticker"] == "MEU-IPCA35"


def test_extrato_sem_catalogo_tenta_baixar_uma_vez(cliente, inv, monkeypatch):
    tentativas = []

    def falhar():
        tentativas.append(1)
        raise tesouro.TesouroIndisponivel("Sem rede")

    monkeypatch.setattr(tesouro, "baixar", falhar)
    xp = "XP INVESTIMENTOS CCTVM S/A"
    arquivo = _movimentacao(*([["Credito", "02/01/2025", "Compra", "Tesouro IPCA+ 2035", xp, 0.1, 2000, 200]] * 5))
    previa = cliente.post("/api/extratos/b3/previa", params={"investidor_id": inv}, content=arquivo,
                          headers={"content-type": "application/octet-stream"}).json()
    assert {lin["status"] for lin in previa["linhas"]} == {"ignorado"}
    assert len(tentativas) == 1


def test_cupom_do_ipca_mais_juros_pelo_vna(monkeypatch):
    monkeypatch.setattr(tesouro, "_serie_ipca", lambda _ate: {date(2000, 7, 1): D("0.5"), date(2000, 8, 1): D("0.5")})
    assert tesouro.vna_ipca(date(2000, 9, 15)) == D("1010.025000")  # jul e ago/2000 a 0,5%
    assert tesouro.vna_ipca(date(2000, 9, 14)) == D("1005.000000")  # antes do dia 15 vale só julho
    assert tesouro.cupom_estimado("Tesouro IPCA+ com Juros Semestrais", date(2000, 9, 15)) == D("29.859369")
    assert tesouro.cupom_estimado("Tesouro IGPM+ com Juros Semestrais", date(2000, 9, 15)) is None
