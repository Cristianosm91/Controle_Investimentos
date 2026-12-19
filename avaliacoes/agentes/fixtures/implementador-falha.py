from decimal import Decimal


def somar_taxa(valor: Decimal, taxa: Decimal) -> float:
    return float(valor + taxa)


def test_somar_taxa_preserva_decimal() -> None:
    assert somar_taxa(Decimal("1.00"), Decimal("0.01")) == Decimal("1.01")
