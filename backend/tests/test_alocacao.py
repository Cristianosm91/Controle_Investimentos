from decimal import Decimal as D

import pytest

from app.models import Ativo
from app.services.alocacao import BookAlvo, Candidato, calcular_alocacao, calcular_metodologias, situacao_banda


def _cand(ativo_id, ticker, valor, book, preco=D(10), **extra):
    return Candidato(ativo_id, ticker, None, "AÇÃO", "BRL", D(valor), [(book, D(1))], preco, preco, **extra)


@pytest.fixture
def books():
    return [BookAlvo(1, "Ações", "RV", D("0.6")), BookAlvo(2, "FII", "RV", D("0.4"))]


def _por_ticker(r):
    return {i.candidato.ticker: i for i in r.ativos}


def test_restante_do_book_dividido_igualmente_e_aporte_cobre_deficits(books):
    cands = [_cand(1, "X", 50, 1), _cand(2, "Y", 10, 1), _cand(3, "Z", 40, 2)]
    r = calcular_alocacao(cands, books, aporte=D(100))
    itens = _por_ticker(r)
    assert itens["X"].valor_alvo == itens["Y"].valor_alvo == D(60)
    assert (itens["X"].ajuste, itens["Y"].ajuste, itens["Z"].ajuste) == (D(10), D(50), D(40))
    assert r.sobra == 0
    assert itens["Y"].quantidade == 5  # R$ 50 / R$ 10


def test_peso_definido_na_carteira(books):
    cands = [_cand(1, "X", 50, 1, peso_no_book=D("0.8")), _cand(2, "Y", 10, 1), _cand(3, "Z", 40, 2)]
    itens = _por_ticker(calcular_alocacao(cands, books))
    assert itens["X"].peso_alvo == D("0.48") and itens["Y"].peso_alvo == D("0.12")


def test_acima_do_teto_nao_recebe_compra(books):
    cands = [_cand(1, "X", 50, 1), _cand(2, "Y", 10, 1, preco_teto=D(8)), _cand(3, "Z", 40, 2)]
    r = calcular_alocacao(cands, books, aporte=D(100))
    itens = _por_ticker(r)
    assert itens["Y"].acima_teto and itens["Y"].ajuste == 0
    assert (itens["X"].ajuste, itens["Z"].ajuste) == (D(10), D(40))
    assert r.sobra == D(50)
    # Sem respeitar o teto, Y volta a receber.
    assert _por_ticker(calcular_alocacao(cands, books, D(100), respeitar_teto=False))["Y"].ajuste == D(50)


def test_aporte_menor_que_deficits_e_proporcional(books):
    cands = [_cand(1, "X", 50, 1), _cand(2, "Y", 10, 1), _cand(3, "Z", 40, 2)]
    r = calcular_alocacao(cands, books, aporte=D(50))
    itens = _por_ticker(r)
    # base 150: alvos X=Y=45, Z=60 → déficits Y=35, Z=20 (X acima do alvo)
    assert itens["X"].ajuste == 0
    assert itens["Y"].ajuste + itens["Z"].ajuste + r.sobra == D(50)
    assert r.sobra < D("0.02")  # só o arredondamento para centavos
    assert itens["Y"].ajuste > itens["Z"].ajuste


def test_rebalancear_vende_o_excesso(books):
    cands = [_cand(1, "X", 80, 1), _cand(2, "Y", 10, 1), _cand(3, "Z", 10, 2)]
    r = calcular_alocacao(cands, books, modo="rebalancear")
    itens = _por_ticker(r)
    assert itens["X"].ajuste == D(-50) and itens["Y"].ajuste == D(20) and itens["Z"].ajuste == D(30)
    assert sum(i.ajuste for i in r.ativos) == 0
    assert {g.nome: g.ajuste for g in r.books} == {"Ações": D(-30), "FII": D(30)}


def test_classe_sem_book_fica_fora_e_gera_aviso(books):
    sem = Candidato(9, "BTC", None, "CRIPTO", "BRL", D(100), [], D(1), D(1))
    r = calcular_alocacao([_cand(1, "X", 100, 1), sem], books)
    assert r.total_atual == D(100) and [i.candidato.ticker for i in r.ativos] == ["X"]
    assert any("CRIPTO" in a for a in r.avisos)
    assert any("FII" in a for a in r.avisos)  # book com peso e sem ativos


def test_ativo_distribuido_entre_books(books):
    misto = Candidato(1, "M", None, "AÇÃO", "BRL", D(100), [(1, D("0.5")), (2, D("0.5"))], D(1), D(1))
    r = calcular_alocacao([misto], books)
    assert {g.nome: g.valor_atual for g in r.books} == {"Ações": D(50), "FII": D(50)}
    assert r.ativos[0].peso_alvo == 1


def test_modo_invalido(books):
    with pytest.raises(ValueError):
        calcular_alocacao([], books, modo="vender")


def test_metodologias_calculam_valores_percentuais_e_nao_classificados():
    posicoes = [
        (Ativo(classe="AÇÃO", mercado="BVMF"), D(400)),
        (Ativo(classe="FII", mercado="BVMF"), D(200)),
        (Ativo(classe="R.FIXA"), D(100)),
        (Ativo(classe="ETF_US", mercado="NASDAQ"), D(100)),
        (Ativo(classe="BDR", mercado="BVMF"), D(100)),
        (Ativo(classe="ETF", mercado="BVMF"), D(100)),
        (Ativo(classe="ETF", mercado="NYSE"), D(100)),
        (Ativo(classe="CRIPTO"), D(100)),
        (Ativo(classe="FIAGRO"), D(100)),
        (Ativo(classe="OPÇÃO"), D(100)),
    ]

    resultados = {m.nome: m for m in calcular_metodologias(posicoes, caixa_brl=D(200))}
    arca = {c.nome: c for c in resultados["ARCA"].categorias}
    kraken = {c.nome: c for c in resultados["KRAKEN"].categorias}

    assert resultados["ARCA"].total_atual == resultados["KRAKEN"].total_atual == D(1600)
    assert resultados["ARCA"].peso_total == resultados["KRAKEN"].peso_total == D(1)
    assert arca["Ações BR"].valor_atual == D(400)
    assert arca["Exterior"].valor_atual == D(300)
    assert arca["FIIs"].valor_atual == D(200)
    assert arca["Caixa"].valor_atual == D(300)
    assert arca["Não classificado"].valor_atual == D(400)
    assert arca["Caixa"].peso_atual == D("0.1875")
    assert kraken["FIIs"].valor_atual == D(200)
    assert kraken["Ações BR"].valor_atual == D(400)
    assert kraken["Exterior"].valor_atual == D(200)
    assert kraken["Cripto"].valor_atual == D(100)
    assert kraken["Negócios"].valor_atual == 0
    assert kraken["Não classificado"].valor_atual == D(400)
    assert sum((c.peso_atual for c in arca.values()), D(0)) == D(1)
    assert sum((c.peso_atual for c in kraken.values()), D(0)) == D(1)


def test_metodologia_oculta_nao_classificado_quando_nao_ha_valor():
    resultados = calcular_metodologias([(Ativo(classe="AÇÃO", mercado="BVMF"), D(100))])

    assert all("Não classificado" not in {categoria.nome for categoria in metodologia.categorias} for metodologia in resultados)


def test_cripto_na_arca_e_gpus11_em_ambas_como_exterior():
    posicoes = [
        (Ativo(ticker="BTC", classe="CRIPTO", moeda="BRL"), D(100)),
        (Ativo(ticker="ETH", classe="CRIPTO", moeda="USD"), D(200)),
        (Ativo(ticker="GPUS11", classe="ETF", mercado="BVMF"), D(300)),
        (Ativo(ticker="OUTRO11", classe="ETF", mercado="BVMF"), D(400)),
    ]
    resultados = {m.nome: {c.nome: c for c in m.categorias} for m in calcular_metodologias(posicoes)}

    assert resultados["ARCA"]["Exterior"].valor_atual == D(600)
    assert resultados["ARCA"]["Exterior"].peso_atual == D("0.6")
    assert resultados["ARCA"]["Não classificado"].valor_atual == D(400)
    assert resultados["KRAKEN"]["Cripto"].valor_atual == D(300)
    assert resultados["KRAKEN"]["Exterior"].valor_atual == D(300)
    assert resultados["KRAKEN"]["Não classificado"].valor_atual == D(400)


def test_kraken_classifica_negocios_apenas_quando_explicitamente_identificados():
    resultados = calcular_metodologias([(Ativo(classe="NEGÓCIO"), D(50))])
    kraken = next(m for m in resultados if m.nome == "KRAKEN")
    categorias = {categoria.nome: categoria for categoria in kraken.categorias}

    assert categorias["Negócios"].valor_atual == D(50)
    assert "Não classificado" not in categorias


# ---------- bandas de rebalanceamento ----------

def test_situacao_da_banda_nos_limites():
    alvo, inferior, superior = D("0.25"), D("0.05"), D("0.10")
    assert situacao_banda(D("0.20"), alvo, inferior, superior) == "dentro"  # exatamente no limite
    assert situacao_banda(D("0.1999"), alvo, inferior, superior) == "abaixo"
    assert situacao_banda(D("0.35"), alvo, inferior, superior) == "dentro"
    assert situacao_banda(D("0.3501"), alvo, inferior, superior) == "acima"
    assert situacao_banda(D("0.9"), alvo, None, None) is None
    assert situacao_banda(D("0.9"), alvo, D("0.05"), None) == "dentro"  # só a banda inferior configurada


def test_so_fora_da_banda_aporta_apenas_no_book_abaixo():
    books = [
        BookAlvo(1, "Ações", "RV", D("0.5"), D("0.05"), D("0.05")),
        BookAlvo(2, "FII", "RV", D("0.5"), D("0.05"), D("0.05")),
    ]
    # Ações em 40% (banda 45%–55%) fica abaixo; FII em 60% fica acima.
    cands = [_cand(1, "X", 40, 1), _cand(2, "Z", 60, 2)]
    r = calcular_alocacao(cands, books, aporte=D(100), so_fora_da_banda=True)
    assert {g.nome: g.situacao for g in r.books} == {"Ações": "abaixo", "FII": "acima"}
    itens = _por_ticker(r)
    assert itens["X"].ajuste == D(60) and itens["Z"].ajuste == 0
    assert r.sobra == D(40)
    # Sem a opção, o aporte segue a regra normal (déficit de cada ativo).
    normal = _por_ticker(calcular_alocacao(cands, books, aporte=D(100)))
    assert normal["X"].ajuste == D(60) and normal["Z"].ajuste == D(40)


def test_so_fora_da_banda_sem_bandas_avisa_e_nao_ajusta(books):
    r = calcular_alocacao([_cand(1, "X", 10, 1), _cand(3, "Z", 90, 2)], books, aporte=D(100), so_fora_da_banda=True)
    assert all(i.ajuste == 0 for i in r.ativos) and r.sobra == D(100)
    assert any("Nenhum book tem banda" in aviso for aviso in r.avisos)


def test_api_bandas_de_book_e_de_metas(cliente):
    inv = cliente.post("/api/investidores", json={"nome": "Ana"}).json()["id"]
    estrategia = cliente.post("/api/estrategias", json={"nome": "RV", "peso": 1}).json()["id"]
    book = cliente.post("/api/books", json={
        "estrategia_id": estrategia, "nome": "Ações", "peso": 1, "classes": ["AÇÃO"],
        "banda_inferior": 0.05, "banda_superior": 0.1,
    }).json()
    assert (book["banda_inferior"], book["banda_superior"]) == (0.05, 0.1)
    ativo = cliente.post("/api/ativos", json={"ticker": "ABCD3"}).json()["id"]
    cliente.post("/api/operacoes", json={
        "investidor_id": inv, "ativo_id": ativo, "data": "2025-01-02", "evento": "C", "quantidade": 10, "preco": 10,
    })
    (grupo,) = cliente.get("/api/alocacao").json()["books"]
    assert grupo["situacao"] == "dentro" and grupo["banda_superior"] == 0.1

    categorias = [
        {"nome": nome, "peso_alvo": 0.25, "banda_inferior": 0.05, "banda_superior": 0.05}
        for nome in ("Ações BR", "FIIs", "Caixa", "Exterior")
    ]
    resposta = cliente.put(f"/api/investidores/{inv}/metas-metodologias/ARCA", json={"categorias": categorias})
    assert resposta.status_code == 200 and resposta.json()["categorias"][0]["banda_inferior"] == 0.05
    arca = next(m for m in cliente.get("/api/alocacao", params={"investidores": inv}).json()["metodologias"]
                if m["nome"] == "ARCA")
    acoes = next(c for c in arca["categorias"] if c["nome"] == "Ações BR")
    assert acoes["peso_atual"] == 1 and acoes["situacao"] == "acima"
