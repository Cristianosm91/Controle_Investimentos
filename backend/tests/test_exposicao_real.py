"""Exposição real: classe considerada na alocação e tipo de FII (papel, tijolo...)."""

import pytest

from app.models import Ativo
from app.services.alocacao import calcular_metodologias
from app.services.exposicao_real import inferir_tipo_fii, tipo_fii


@pytest.mark.parametrize(
    ("setor", "subsetor", "esperado"),
    [
        ("Fundos Imobiliários", "Títulos e Val. Mob.", "PAPEL"),
        (None, "Recebíveis imobiliários (CRI)", "PAPEL"),
        (None, "Lajes Corporativas", "TIJOLO"),
        ("Imobiliário", "Logística", "TIJOLO"),
        (None, "Híbrido", "HIBRIDO"),
        (None, "Fundo de Fundos", "FOF"),
        (None, "Agricultura", None),
        (None, None, None),
    ],
)
def test_inferencia_do_tipo_de_fii(setor, subsetor, esperado):
    assert inferir_tipo_fii(setor, subsetor) == esperado


def test_sigla_curta_so_casa_como_palavra_inteira():
    assert inferir_tipo_fii(None, "Crianças e lazer") is None  # "cri" dentro de outra palavra


def test_tipo_manual_prevalece_e_so_vale_para_fii():
    assert tipo_fii(Ativo(classe="FII", subsetor="Lajes Corporativas", tipo_fii="PAPEL")) == ("PAPEL", False)
    assert tipo_fii(Ativo(classe="FII", subsetor="Lajes Corporativas")) == ("TIJOLO", True)
    assert tipo_fii(Ativo(classe="AÇÃO", subsetor="Lajes Corporativas")) == (None, False)


def test_classe_de_exposicao_muda_a_categoria_da_metodologia():
    etf_renda_fixa = Ativo(ticker="IMAB11", classe="ETF", mercado="BVMF", classe_exposicao="R.FIXA")
    resultados = {m.nome: {c.nome: c for c in m.categorias} for m in calcular_metodologias([(etf_renda_fixa, 100)])}
    assert resultados["ARCA"]["Caixa"].valor_atual == 100
    assert "Não classificado" not in resultados["ARCA"]


def test_api_exposicao_real_no_book_e_na_posicao(cliente):
    inv = cliente.post("/api/investidores", json={"nome": "Ana"}).json()["id"]
    estrategia = cliente.post("/api/estrategias", json={"nome": "Geral", "peso": 1}).json()["id"]
    cliente.post("/api/books", json={"estrategia_id": estrategia, "nome": "Renda fixa", "peso": 1, "classes": ["R.FIXA"]})
    ativo = cliente.post("/api/ativos", json={"ticker": "IMAB11", "classe": "ETF"}).json()["id"]
    cliente.post("/api/operacoes", json={
        "investidor_id": inv, "ativo_id": ativo, "data": "2025-01-02", "evento": "C", "quantidade": 10, "preco": 10,
    })
    assert cliente.get("/api/posicoes").json()[0]["book"] is None

    resposta = cliente.patch(f"/api/ativos/{ativo}/classe", json={"classe_exposicao": " r.fixa "})
    assert resposta.status_code == 200 and resposta.json()["classe_exposicao"] == "R.FIXA"
    (posicao,) = cliente.get("/api/posicoes").json()
    assert posicao["classe"] == "ETF"  # a classe cadastrada (IR, filtros) não muda
    assert posicao["classe_exposicao"] == "R.FIXA" and posicao["book"] == "Renda fixa"

    # Um formulário que não envia os campos de exposição não os apaga.
    cliente.put(f"/api/ativos/{ativo}", json={"ticker": "IMAB11", "classe": "ETF", "nome": "ETF IMA-B"})
    assert cliente.get("/api/ativos").json()[0]["classe_exposicao"] == "R.FIXA"

    assert cliente.patch(f"/api/ativos/{ativo}/classe", json={"classe_exposicao": ""}).json()["classe_exposicao"] is None
    assert cliente.patch(f"/api/ativos/{ativo}/classe", json={"tipo_fii": "CASA"}).status_code == 422


def test_api_tipo_de_fii_inferido_na_posicao(cliente):
    inv = cliente.post("/api/investidores", json={"nome": "Ana"}).json()["id"]
    fii = cliente.post("/api/ativos", json={"ticker": "HGLG11", "classe": "FII", "subsetor": "Logística"}).json()["id"]
    cliente.post("/api/operacoes", json={
        "investidor_id": inv, "ativo_id": fii, "data": "2025-01-02", "evento": "C", "quantidade": 1, "preco": 100,
    })
    (posicao,) = cliente.get("/api/posicoes").json()
    assert (posicao["tipo_fii"], posicao["tipo_fii_inferido"]) == ("TIJOLO", True)
    cliente.patch(f"/api/ativos/{fii}/classe", json={"tipo_fii": "hibrido"})
    (posicao,) = cliente.get("/api/posicoes").json()
    assert (posicao["tipo_fii"], posicao["tipo_fii_inferido"]) == ("HIBRIDO", False)
