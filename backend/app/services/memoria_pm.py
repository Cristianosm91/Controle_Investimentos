"""Memória de cálculo do preço médio: como cada operação mudou cotas, custo e PM de um ativo.

Reaplica as operações com o mesmo motor da carteira (`Carteira.aplicar`), sem fórmula própria; a
última linha bate com a posição exibida no Portfólio. Com vários investidores, cada operação é
aplicada à posição do seu investidor e a linha mostra o total consolidado depois dela.
"""

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date
from decimal import Decimal

from .posicao import ZERO, Carteira, Movimento, ordenar


@dataclass(frozen=True)
class PassoPM:
    operacao_id: int
    investidor_id: int
    data: date
    evento: str
    daytrade: bool
    preco: Decimal
    cambio: Decimal
    quantidade: Decimal  # variação de cotas da posição
    custo: Decimal  # variação do custo total da posição (BRL)
    lucro_realizado: Decimal
    quantidade_depois: Decimal
    custo_depois: Decimal

    @property
    def preco_medio_depois(self) -> Decimal | None:
        return self.custo_depois / self.quantidade_depois if self.quantidade_depois else None


def _totais(carteira: Carteira) -> tuple[Decimal, Decimal]:
    quantidade = sum((p.quantidade for p in carteira.posicoes.values()), ZERO)
    custo = sum((p.custo for p in carteira.posicoes.values()), ZERO)
    return quantidade, custo


def calcular(movimentos: Iterable[Movimento]) -> list[PassoPM]:
    """Passo a passo para os movimentos de um único ativo."""
    carteira = Carteira()
    passos = []
    for m in ordenar(movimentos):
        quantidade_antes, custo_antes = _totais(carteira)
        lucro = carteira.aplicar(m)
        quantidade, custo = _totais(carteira)
        passos.append(
            PassoPM(
                m.ordem, m.investidor_id, m.data, m.evento, m.daytrade, m.preco, m.cambio,
                quantidade - quantidade_antes, custo - custo_antes, lucro, quantidade, custo,
            )
        )
    return passos
