"""Análise do período: risco, conta do dinheiro, TIR do período e explicação.

Valores esperados vêm de cálculo à mão ou do módulo `statistics` da biblioteca padrão (fonte independente).
"""

import math
import statistics
from datetime import date
from decimal import Decimal as D

import pytest

from app.services import analise as a
from app.services.posicao import Movimento
from app.services.rentabilidade import Mes

MESES = [date(2025, 1, 31), date(2025, 2, 28), date(2025, 3, 31)]
RETORNOS = [D("0.10"), D("-0.05"), D("0.02")]


def test_volatilidade_e_sharpe_batem_com_statistics():
    r = a.risco(list(zip(MESES, RETORNOS, strict=True)), [D("0.01")] * 3)
    floats = [float(v) for v in RETORNOS]
    assert float(r.volatilidade_aa) == pytest.approx(statistics.stdev(floats) * math.sqrt(12))
    excessos = [v - 0.01 for v in floats]
    assert float(r.sharpe) == pytest.approx(statistics.mean(excessos) / statistics.stdev(excessos) * math.sqrt(12))
    assert r.meses == 3 and r.meses_sharpe == 3


def test_sharpe_ignora_meses_sem_cdi_e_exige_dois_meses():
    r = a.risco(list(zip(MESES, RETORNOS, strict=True)), [D("0.01"), None, None])
    assert r.sharpe is None and r.meses_sharpe == 1
    assert a.risco([(MESES[0], D("0.1"))], [D("0.01")]).volatilidade_aa is None


def test_drawdown_maximo_pico_vale_e_atual():
    # Cota: 1,10 → 1,045 → 1,0659; pior queda = 1,045 / 1,10 − 1 = −5%.
    r = a.risco(list(zip(MESES, RETORNOS, strict=True)), [None] * 3)
    assert r.drawdown_maximo == D("1.045") / D("1.10") - 1
    assert (r.drawdown_pico, r.drawdown_vale) == (MESES[0], MESES[1])
    assert r.drawdown_atual == D("1.0659") / D("1.10") - 1


def test_drawdown_que_comeca_no_primeiro_mes_tem_pico_no_inicio_do_periodo():
    r = a.risco([(MESES[0], D("-0.2")), (MESES[1], D("0.1"))], [None, None])
    assert r.drawdown_maximo == D("-0.2")
    assert r.drawdown_pico == date(2024, 12, 31) and r.drawdown_vale == MESES[0]


def _mov(dia, evento, quantidade, preco):
    return Movimento(1, 1, dia, evento, D(quantidade), D(preco))


def test_conta_do_dinheiro_pelo_fluxo_de_caixa():
    movimentos = [
        _mov(date(2024, 12, 15), "C", 999, 1),  # antes do período: fora da conta
        _mov(date(2025, 1, 10), "C", 100, 10),
        _mov(date(2025, 2, 10), "V", -40, 15),
        _mov(date(2025, 3, 10), "AMORTIZACAO", 60, -1),
    ]
    renda = [(date(2025, 2, 1), D(30), False), (date(2025, 3, 1), D(5), True)]
    conta = a.conta_periodo(movimentos, renda, date(2024, 12, 31), date(2025, 3, 31), D(0), D(1200))
    assert (conta.compras, conta.vendas, conta.amortizacoes, conta.proventos, conta.aluguel) == (
        D(1000), D(600), D(60), D(30), D(5),
    )
    # Patrimônio + vendas + amortizações + proventos + aluguel − compras = 1200 + 600 + 60 + 30 + 5 − 1000.
    assert conta.resultado == D(895)
    assert conta.aporte_liquido == D(305)
    assert conta.valorizacao == D(860)
    assert conta.retorno_simples == D(895) / D(305)
    assert conta.crescimento_patrimonio is None  # sem patrimônio inicial


def test_retorno_simples_indefinido_sem_capital_aplicado():
    conta = a.ContaPeriodo(date(2024, 12, 31), date(2025, 1, 31), D(0), D(100), vendas=D(500))
    assert conta.capital_aplicado < 0 and conta.retorno_simples is None


def test_tir_do_periodo_considera_patrimonio_inicial():
    conta = a.ContaPeriodo(date(2024, 12, 31), date(2025, 12, 31), D(1000), D(1100))
    assert a.tir_periodo([], [], conta, date(2025, 12, 31)) == pytest.approx(0.10)


def test_anualizar_so_a_partir_de_12_meses():
    assert a.anualizar(D("0.21"), 24) == pytest.approx(D("0.10"))
    assert a.anualizar(D("0.05"), 11) is None


def _mes(dia, twr, sem_cotacao=()):
    return Mes(dia, D(0), D(0), D(0), D(0), D(0), D(0), D(0), D(0), D(twr), D(0), list(sem_cotacao))


def test_explicacao_cita_meses_pequenos_e_twr_acima_da_tir():
    meses = [_mes(date(2025, m, 28), "0.05") for m in range(1, 5)] + [_mes(date(2025, 5, 31), "-0.02", [7])]
    conta = a.ContaPeriodo(date(2024, 12, 31), date(2025, 5, 31), D(0), D(10_000), compras=D(9_000))
    texto = a.explicar(
        conta, meses, [D(100)] * 4 + [D(9_000)], D("0.19"), D("0.20"), 0.05, D("0.04"), None,
        a.risco([(m.data, m.twr) for m in meses], [None] * 5),
    )
    assert any("em 4 deles o capital era pequeno" in linha for linha in texto)
    assert any("supera a TIR" in linha for linha in texto)
    assert any("acima do CDI" in linha for linha in texto)
    assert any("1 mês sem cotação" in linha for linha in texto)


def test_quantidade_meses_usa_singular_e_plural():
    assert a._quantidade_meses(1) == "1 mês"
    assert a._quantidade_meses(12) == "12 meses"
