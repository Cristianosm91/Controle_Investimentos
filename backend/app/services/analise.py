"""Análise de um período da série mensal: risco, "conta do dinheiro" e explicação em texto.

Funções puras sobre a série de `rentabilidade.serie_mensal` (nada é recalculado de outro jeito):

- Volatilidade anualizada = desvio-padrão amostral (n − 1) dos retornos mensais (TWR) × √12.
- Índice de Sharpe (ex-post, Sharpe 1994) = média ÷ desvio-padrão amostral do excesso mensal
  (TWR do mês − CDI do mês) × √12; só meses com CDI disponível.
- Drawdown = queda da cota (Π(1 + TWR)) em relação ao maior valor anterior; o máximo é a pior queda.
- Conta do dinheiro (fluxo de caixa): resultado = patrimônio final − patrimônio inicial − compras
  + vendas + amortizações + transferências + proventos + aluguel. Pode diferir da soma do resultado
  mensal quando há bonificação com custo atribuído (ela entra no custo, mas não é dinheiro).
"""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal

from . import rentabilidade as r
from .posicao import ZERO, Movimento

UM = Decimal(1)
DOZE = Decimal(12)
RAIZ_12 = DOZE.sqrt()
MESES_ANUALIZAR = 12
_LIMITE_PATRIMONIO_PEQUENO = Decimal("0.2")  # fração do patrimônio final
_MIN_MESES_PEQUENOS = 3
_DIFERENCA_RELEVANTE = Decimal("0.03")  # 3 p.p. ao ano entre TWR e TIR


def _desvio_amostral(valores: Sequence[Decimal]) -> Decimal | None:
    if len(valores) < 2:
        return None
    media = sum(valores, ZERO) / len(valores)
    return (sum(((v - media) ** 2 for v in valores), ZERO) / (len(valores) - 1)).sqrt()


@dataclass
class Risco:
    meses: int
    volatilidade_aa: Decimal | None
    sharpe: Decimal | None
    meses_sharpe: int
    drawdown_maximo: Decimal | None  # ≤ 0
    drawdown_pico: date | None
    drawdown_vale: date | None
    drawdown_atual: Decimal | None


def risco(retornos: Sequence[tuple[date, Decimal]], cdi: Sequence[Decimal | None]) -> Risco:
    """`retornos`: (fim do mês, TWR do mês); `cdi`: CDI do mesmo mês (None sem dado)."""
    if not retornos:
        return Risco(0, None, None, 0, None, None, None, None)
    valores = [v for _, v in retornos]
    desvio = _desvio_amostral(valores)
    volatilidade = desvio * RAIZ_12 if desvio is not None else None

    excessos = [v - c for v, c in zip(valores, cdi, strict=True) if c is not None]
    desvio_excesso = _desvio_amostral(excessos)
    sharpe = (
        sum(excessos, ZERO) / len(excessos) / desvio_excesso * RAIZ_12
        if desvio_excesso
        else None
    )

    # A cota começa em 1 no fim do mês anterior ao primeiro mês do período.
    cota = pico = UM
    data_pico = r.fim_do_mes(retornos[0][0].replace(day=1) - timedelta(days=1))
    pior = ZERO
    pico_pior = vale_pior = None
    queda = ZERO
    for dia, v in retornos:
        cota *= UM + v
        if cota > pico:
            pico, data_pico = cota, dia
        queda = cota / pico - UM if pico else ZERO
        if queda < pior:
            pior, pico_pior, vale_pior = queda, data_pico, dia
    return Risco(len(valores), volatilidade, sharpe, len(excessos), pior, pico_pior, vale_pior, queda)


@dataclass
class ContaPeriodo:
    inicio: date  # fim do mês anterior ao período (data do patrimônio inicial)
    fim: date
    patrimonio_inicial: Decimal
    patrimonio_final: Decimal
    compras: Decimal = ZERO
    vendas: Decimal = ZERO
    amortizacoes: Decimal = ZERO
    transferencias: Decimal = ZERO  # saldo das transferências: positivo = saiu mais do que entrou
    proventos: Decimal = ZERO
    aluguel: Decimal = ZERO

    @property
    def aporte_liquido(self) -> Decimal:
        """Dinheiro novo colocado no período (compras menos tudo que saiu da carteira)."""
        return self.compras - self.vendas - self.amortizacoes - self.transferencias - self.proventos - self.aluguel

    @property
    def resultado(self) -> Decimal:
        return self.patrimonio_final - self.patrimonio_inicial - self.aporte_liquido

    @property
    def valorizacao(self) -> Decimal:
        return self.resultado - self.proventos - self.aluguel

    @property
    def capital_aplicado(self) -> Decimal:
        return self.patrimonio_inicial + self.aporte_liquido

    @property
    def retorno_simples(self) -> Decimal | None:
        """Resultado sobre o capital aplicado (patrimônio inicial + aporte líquido)."""
        return self.resultado / self.capital_aplicado if self.capital_aplicado > 0 else None

    @property
    def crescimento_patrimonio(self) -> Decimal | None:
        return self.patrimonio_final / self.patrimonio_inicial - UM if self.patrimonio_inicial else None


def conta_periodo(
    movimentos: Sequence[Movimento],
    renda: Sequence[tuple[date, Decimal, bool]],
    inicio: date,
    fim: date,
    patrimonio_inicial: Decimal,
    patrimonio_final: Decimal,
) -> ContaPeriodo:
    """Fluxos com data em (`inicio`, `fim`]; `renda`: (data, valor líquido, é aluguel)."""
    conta = ContaPeriodo(inicio, fim, patrimonio_inicial, patrimonio_final)
    for m in movimentos:
        if not inicio < m.data <= fim:
            continue
        valor = r.caixa(m)
        if m.evento == "C":
            conta.compras -= valor
        elif m.evento in ("V", "VENDA_SUBSCRICAO"):
            conta.vendas += valor
        elif m.evento in ("AMORTIZACAO", "R_CAP"):
            conta.amortizacoes += valor
        elif m.evento == "TRANSFERENCIA":
            conta.transferencias += valor
    for dia, valor, aluguel in renda:
        if inicio < dia <= fim:
            if aluguel:
                conta.aluguel += valor
            else:
                conta.proventos += valor
    return conta


def tir_periodo(
    movimentos: Sequence[Movimento],
    renda: Sequence[tuple[date, Decimal]],
    conta: ContaPeriodo,
    data_final: date,
) -> float | None:
    """TIR anual do período: patrimônio inicial como aporte, fluxos do período e patrimônio final como resgate."""
    fluxos = [(m.data, float(r.caixa(m))) for m in movimentos if conta.inicio < m.data <= conta.fim]
    fluxos += [(d, float(v)) for d, v in renda if conta.inicio < d <= conta.fim]
    if conta.patrimonio_inicial:
        fluxos.append((conta.inicio, -float(conta.patrimonio_inicial)))
    fluxos.append((data_final, float(conta.patrimonio_final)))
    return r.xirr(fluxos)


def anualizar(acumulado: Decimal | None, meses: int) -> Decimal | None:
    """Taxa equivalente ao ano; não anualiza menos de 12 meses (distorceria o número)."""
    if acumulado is None or meses < MESES_ANUALIZAR or acumulado <= -UM:
        return None
    return Decimal(str((1 + float(acumulado)) ** (MESES_ANUALIZAR / meses) - 1))


# ---------- explicação em texto ----------

def _pct(v: Decimal | float) -> str:
    return f"{float(v) * 100:,.2f}%".replace(",", "X").replace(".", ",").replace("X", ".")


def _pp(v: Decimal | float) -> str:
    return f"{abs(float(v)) * 100:,.2f} p.p.".replace(",", "X").replace(".", ",").replace("X", ".")


def _brl(v: Decimal) -> str:
    texto = f"{abs(float(v)):,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"{'−' if v < 0 else ''}R$ {texto}"


def _mes(d: date) -> str:
    return f"{d:%m/%Y}"


def _quantidade_meses(quantidade: int) -> str:
    return f"{quantidade} {'mês' if abs(quantidade) == 1 else 'meses'}"


def explicar(
    conta: ContaPeriodo,
    meses: Sequence[r.Mes],
    bases: Sequence[Decimal],
    twr: Decimal | None,
    twr_aa: Decimal | None,
    tir_aa: float | None,
    cdi: Decimal | None,
    ibov: Decimal | None,
    risco_periodo: Risco,
) -> list[str]:
    """Frases determinísticas sobre o período; `bases[i]` é o capital sobre o qual a TWR do mês i foi medida."""
    linhas = []
    sinal = "ganhou" if conta.resultado >= 0 else "perdeu"
    linhas.append(
        f"Em reais, a carteira {sinal} {_brl(abs(conta.resultado))} no período: o patrimônio foi de "
        f"{_brl(conta.patrimonio_inicial)} para {_brl(conta.patrimonio_final)}, com {_brl(conta.compras)} em compras, "
        f"{_brl(conta.vendas + conta.amortizacoes)} em vendas e amortizações e "
        f"{_brl(conta.proventos + conta.aluguel)} em proventos e aluguel."
    )
    if twr is not None:
        comparacoes = []
        for nome, referencia in (("CDI", cdi), ("Ibovespa", ibov)):
            if referencia is not None:
                lado = "acima" if twr >= referencia else "abaixo"
                comparacoes.append(f"{_pp(twr - referencia)} {lado} do {nome} ({_pct(referencia)})")
        complemento = f", {' e '.join(comparacoes)}" if comparacoes else ""
        linhas.append(f"A TWR acumulada foi de {_pct(twr)}{complemento}.")

    if meses and len(meses) == len(bases) and conta.patrimonio_final > 0:
        limite = conta.patrimonio_final * _LIMITE_PATRIMONIO_PEQUENO
        pequenos = [(m, b) for m, b in zip(meses, bases, strict=True) if 0 < b < limite]
        if len(pequenos) >= _MIN_MESES_PEQUENOS and len(pequenos) < len(meses):
            efeito = UM
            for m, _ in pequenos:
                efeito *= UM + m.twr
            linhas.append(
                f"A TWR dá o mesmo peso a todos os meses: em {len(pequenos)} deles o capital era pequeno "
                f"(no máximo {_brl(max(b for _, b in pequenos))}, entre {_mes(pequenos[0][0].data)} e "
                f"{_mes(pequenos[-1][0].data)}) e, juntos, somaram {_pct(efeito - UM)} de TWR, "
                "embora pesem pouco no resultado em reais."
            )

    if twr_aa is not None and tir_aa is not None:
        diferenca = twr_aa - Decimal(str(tir_aa))
        if diferenca > _DIFERENCA_RELEVANTE:
            linhas.append(
                f"A TWR anualizada ({_pct(twr_aa)}) supera a TIR ({_pct(tir_aa)}): os aportes maiores entraram "
                "em fases de desempenho pior, e o dinheiro estava mais presente quando a carteira rendia menos."
            )
        elif diferenca < -_DIFERENCA_RELEVANTE:
            linhas.append(
                f"A TIR ({_pct(tir_aa)}) supera a TWR anualizada ({_pct(twr_aa)}): os aportes maiores entraram "
                "antes das fases boas, e o dinheiro estava mais presente quando a carteira rendia mais."
            )
        else:
            linhas.append(
                f"TWR anualizada ({_pct(twr_aa)}) e TIR ({_pct(tir_aa)}) estão próximas: o momento dos aportes "
                "pouco mudou o resultado."
            )
    elif len(meses) < MESES_ANUALIZAR:
        linhas.append(
            "Período menor que 12 meses: a TWR não é anualizada e a TIR, que é anual, pode exagerar ganhos "
            "ou perdas de curto prazo."
        )

    if len(meses) >= 2:
        melhor = max(meses, key=lambda m: m.twr)
        pior = min(meses, key=lambda m: m.twr)
        linhas.append(
            f"Melhor mês: {_mes(melhor.data)} ({_pct(melhor.twr)}); pior mês: {_mes(pior.data)} ({_pct(pior.twr)})."
        )
    if risco_periodo.drawdown_maximo is not None and risco_periodo.drawdown_maximo < Decimal("-0.01"):
        linhas.append(
            f"A maior queda acumulada (drawdown) foi de {_pct(risco_periodo.drawdown_maximo)}, do pico em "
            f"{_mes(risco_periodo.drawdown_pico)} ao vale em {_mes(risco_periodo.drawdown_vale)}."
        )
    sem_cotacao = sum(1 for m in meses if m.sem_cotacao)
    if sem_cotacao:
        linhas.append(
            f"{_quantidade_meses(sem_cotacao)} sem cotação histórica usam o custo como valor de mercado, o que reduz a "
            "oscilação aparente e pode subestimar a volatilidade."
        )
    return linhas
