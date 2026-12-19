import io
from datetime import date
from decimal import Decimal

import openpyxl
import pytest

from app.dominio import EVENTOS_PLANILHA_CODIGOS, EVENTOS_PLANILHA_NAO_SUPORTADOS
from app.services import modelos
from app.services.extrato_b3 import leitor


def _linha(evento: str, quantidade: str, preco: str, ticker: str = "PETR4", moeda: str = "BRL"):
    return leitor._linha_planilha_operacoes(
        12,
        date(2026, 1, 5),
        {"ticker": ticker, "evento": evento, "moeda": moeda},
        Decimal(quantidade),
        Decimal(preco),
        "XP",
    )


def test_siglas_operacionais_normalizam_para_eventos_do_dominio():
    casos = [
        (" c ", "100", "10", "C", Decimal("100"), False),
        ("v", "10", "11", "V", Decimal("-10"), False),
        ("ipo", "10", "5", "C", Decimal("10"), False),
        ("sub", "10", "5", "C", Decimal("10"), False),
        ("bn", "5", "4.96", "BONIFICACAO", Decimal("5"), False),
        ("AM", "10", "-0.5", "AMORTIZACAO", Decimal("10"), False),
        ("R.CAP", "0", "50", "R_CAP", Decimal(0), False),
        ("DT", "2", "10", "C", Decimal("2"), True),
        ("DT", "-2", "10", "V", Decimal("-2"), True),
        ("DESDOBRAMENTO", "5", "0", "DESDOBRAMENTO", Decimal("5"), False),
        ("GRUPAMENTO", "-5", "0", "DESDOBRAMENTO", Decimal("-5"), False),
        ("S/I", "100", "0", "DESDOBRAMENTO", Decimal("100"), False),
        ("S/I", "-100", "0", "DESDOBRAMENTO", Decimal("-100"), False),
        ("TC", "-10", "10", "TRANSFERENCIA", Decimal("-10"), False),
        ("AT", "10", "10", "TRANSFERENCIA", Decimal("10"), False),
        ("V.SUB", "3", "2", "VENDA_SUBSCRICAO", Decimal("-3"), False),
        ("V.SUB", "-3", "2", "VENDA_SUBSCRICAO", Decimal("-3"), False),
        ("CISAO", "10", "-1", "CISAO", Decimal("10"), False),
    ]

    for codigo, quantidade, preco, evento, sinal, daytrade in casos:
        linha = _linha(codigo, quantidade, preco)
        assert linha.tipo == "OPERACAO", linha.motivo
        assert linha.evento == evento
        assert linha.quantidade == sinal
        assert linha.daytrade is daytrade
        assert linha.evento_original == codigo.strip().upper()


def test_sigla_desconhecida_e_codigo_valido_nao_suportado_identificam_linha():
    desconhecido = _linha("XX", "1", "10")
    assert desconhecido.tipo == "IGNORADA"
    assert "Linha 12" in desconhecido.motivo
    assert "'XX'" in desconhecido.motivo
    assert "não reconhecido" in desconhecido.motivo

    nao_suportado = _linha("EX.OPC", "1", "10")
    assert nao_suportado.tipo == "IGNORADA"
    assert "Linha 12" in nao_suportado.motivo
    assert "'EX.OPC'" in nao_suportado.motivo
    assert "não suportado" in nao_suportado.motivo


@pytest.mark.parametrize("codigo", EVENTOS_PLANILHA_NAO_SUPORTADOS)
def test_codigos_documentados_fora_do_modelo_rejeitam_com_motivo(codigo: str):
    linha = _linha(codigo, "1", "10")

    assert linha.tipo == "IGNORADA"
    assert "Linha 12" in linha.motivo
    assert f"'{codigo}'" in linha.motivo
    assert "não suportado" in linha.motivo


def test_validacao_exige_sinais_e_campos_compativeis_com_evento():
    amortizacao_invalida = _linha("AM", "0", "-50")
    assert amortizacao_invalida.tipo == "IGNORADA"
    assert "AM" in amortizacao_invalida.motivo
    assert "quantidade/preço" in amortizacao_invalida.motivo

    restituicao = _linha("R.CAP", "0", "50")
    assert restituicao.tipo == "OPERACAO"
    assert restituicao.evento == "R_CAP"
    assert restituicao.quantidade == 0
    assert restituicao.preco == -50
    assert restituicao.valor == 50

    restituicao_invalida = _linha("R.CAP", "1", "50")
    assert restituicao_invalida.tipo == "IGNORADA"
    assert "quantidade/preço" in restituicao_invalida.motivo

    bonificacao_invalida = _linha("BN", "2", "0")
    assert bonificacao_invalida.tipo == "IGNORADA"
    assert "BN" in bonificacao_invalida.motivo

    venda_negativa = _linha("V", "-10", "11")
    assert venda_negativa.tipo == "OPERACAO"
    assert venda_negativa.quantidade == Decimal("-10")

    ticker_curto_em_usd = _linha("C", "1", "200", ticker="O", moeda="USD")
    assert ticker_curto_em_usd.tipo == "OPERACAO"
    assert ticker_curto_em_usd.ticker == "O"
    assert ticker_curto_em_usd.moeda == "USD"

    bonificacao = _linha("BN", "5", "4.96")
    assert bonificacao.tipo == "OPERACAO"
    assert bonificacao.preco == Decimal("4.96")

    desdobramento_invalido = _linha("DESDOBRAMENTO", "2", "5")
    assert desdobramento_invalido.tipo == "IGNORADA"
    assert "DESDOBRAMENTO" in desdobramento_invalido.motivo

    taxa_negativa = leitor._linha_planilha_operacoes(
        12,
        date(2026, 1, 5),
        {"ticker": "PETR4", "evento": "C", "moeda": "BRL", "taxas": "-1"},
        Decimal("1"),
        Decimal("10"),
        "XP",
    )
    assert taxa_negativa.tipo == "IGNORADA"
    assert "taxas e IRRF não podem ser negativos" in taxa_negativa.motivo


def test_modelo_explica_eventos_e_apresenta_a_lista_suportada():
    _, conteudo = modelos.gerar("planilha-operacoes")
    livro = openpyxl.load_workbook(io.BytesIO(conteudo))
    instrucoes = "\n".join(str(c.value or "") for linha in livro["Instruções"] for c in linha)

    assert all(codigo in instrucoes for codigo in EVENTOS_PLANILHA_CODIGOS)
    assert "Restituição de capital" in instrucoes
    assert "Modelo personalizado" in instrucoes
    assert "Proventos" in instrucoes
    assert "não são suportados" in instrucoes
