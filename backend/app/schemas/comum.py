from decimal import Decimal
from typing import Annotated, TypeVar

from pydantic import BaseModel, ConfigDict, PlainSerializer

from ..dominio import (
    EVENTOS_OPERACAO,
    MOEDAS,
)

T = TypeVar("T")

# Decimal no banco/cálculo, número no JSON (o front só exibe).
Num = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]


class _Saida(BaseModel):
    model_config = ConfigDict(from_attributes=True)


def _validar_moeda(moeda: str, cambio: Decimal) -> None:
    if moeda not in MOEDAS:
        raise ValueError(f"Moeda deve ser uma de {MOEDAS}")
    if moeda == "BRL" and cambio != 1:
        raise ValueError("Lançamento em BRL deve ter câmbio 1")


def _validar_evento_operacao(evento: str, quantidade: Decimal, preco: Decimal) -> None:
    if evento not in EVENTOS_OPERACAO:
        raise ValueError(f"Evento inválido: {evento}")
    regras = {
        "C": quantidade > 0 and preco >= 0,
        "BONIFICACAO": quantidade > 0 and preco >= 0,
        "V": quantidade < 0 and preco >= 0,
        "VENDA_SUBSCRICAO": quantidade < 0 and preco >= 0,
        "DESDOBRAMENTO": quantidade != 0,
        "TRANSFERENCIA": quantidade != 0 and preco >= 0,
        "AMORTIZACAO": quantidade > 0 and preco <= 0,
        "CISAO": quantidade > 0 and preco <= 0,
        "R_CAP": quantidade == 0 and preco < 0,
    }
    if not regras[evento]:
        raise ValueError(f"Quantidade/preço incompatíveis com o evento {evento}")


