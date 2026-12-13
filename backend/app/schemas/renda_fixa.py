from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal, TypeVar

from pydantic import BaseModel, Field, PlainSerializer, field_validator, model_validator

from ..dominio import (
    TIPOS_TESOURO,
)
from .cadastros import AtivoOut
from .lancamentos import OperacaoOut

T = TypeVar("T")

# Decimal no banco/cálculo, número no JSON (o front só exibe).
Num = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]



# ---------- Renda fixa ----------

class ItemRendaFixaOut(BaseModel):
    investidor_id: int
    ativo_id: int
    ticker: str
    nome: str | None
    classe: str
    moeda: str
    descricao: str
    isento_ir: bool
    data_vencimento: date | None
    dias_para_vencer: int | None
    quantidade: Num
    custo: Num
    bruto: Num
    iof: Num
    ir: Num
    liquido: Num
    aliquota_ir: Num | None
    bruto_vencimento: Num | None
    liquido_vencimento: Num | None
    preco_unitario: Num | None = None
    tesouro_tipo: str | None = None
    liquidez_diaria: bool | None = None
    juros_recebidos: Num = 0


class RendaFixaOut(BaseModel):
    itens: list[ItemRendaFixaOut]
    custo: Num
    bruto: Num
    impostos: Num
    liquido: Num
    liquido_vencimento: Num | None


# ---------- Renda fixa: aplicação, resgate, conferência, pendências e saldos ----------

class TituloTesouroIn(BaseModel):
    tipo: str
    vencimento: date

    @field_validator("tipo")
    @classmethod
    def _tipo(cls, v: str) -> str:
        if v not in TIPOS_TESOURO:
            raise ValueError(f"Título do Tesouro deve ser um de {tuple(TIPOS_TESOURO)}")
        return v


class NovoTituloIn(BaseModel):
    """Título novo (CDB, LCI, LCA...): o ativo é criado junto com a primeira aplicação."""

    tipo: str = Field(min_length=1, max_length=20, description="CDB, LCI, LCA, CRI, CRA, LC, Debênture...")
    emissor: str | None = Field(default=None, max_length=60)
    ticker: str | None = Field(default=None, max_length=20, description="Vazio = gerado a partir de tipo e emissor")
    nome: str | None = Field(default=None, max_length=120)
    indexador: str | None = Field(default=None, description="Vazio = saldo manual")
    indexador_pct: Decimal | None = Field(default=None, gt=0)
    taxa_aa: Decimal | None = Field(default=None, gt=-1)
    data_vencimento: date | None = None
    isento_ir: bool = False
    liquidez_diaria: bool | None = None
    cnpj: str | None = None

    @field_validator("ticker", "nome", "emissor", "cnpj")
    @classmethod
    def _vazio(cls, v: str | None) -> str | None:
        return v.strip() or None if v else None


class AplicacaoIn(BaseModel):
    investidor_id: int = Field(gt=0)
    corretora_id: int | None = Field(default=None, gt=0)
    data: date
    quantidade: Decimal = Field(gt=0, description="Títulos (Tesouro) ou cotas")
    preco: Decimal = Field(gt=0, description="PU do Tesouro ou valor da cota na data")
    taxas: Decimal = Field(default=Decimal(0), ge=0)
    observacao: str | None = Field(default=None, max_length=200)
    ativo_id: int | None = Field(default=None, gt=0)
    novo: NovoTituloIn | None = None
    tesouro: TituloTesouroIn | None = None

    @model_validator(mode="after")
    def _destino(self) -> "AplicacaoIn":
        if sum(x is not None for x in (self.ativo_id, self.novo, self.tesouro)) != 1:
            raise ValueError("Informe um destino: título do Tesouro, título novo ou ativo existente")
        if self.novo is not None and self.preco != 1:
            raise ValueError("Título novo começa com cota 1: informe quantidade = valor aplicado e preço 1")
        return self


class AplicacaoOut(BaseModel):
    ativo: AtivoOut
    operacao: OperacaoOut


class PreviaResgateIn(BaseModel):
    investidor_id: int = Field(gt=0)
    ativo_id: int = Field(gt=0)
    data: date
    quantidade: Decimal | None = Field(default=None, gt=0, description="Vazio = pelo valor ou resgate total")
    valor_bruto: Decimal | None = Field(default=None, gt=0)
    preco: Decimal | None = Field(default=None, gt=0, description="Vazio = PU/cota da data")


class LoteResgateOut(BaseModel):
    data: date
    quantidade: Num
    custo: Num
    bruto: Num
    dias: int
    aliquota_iof: Num
    aliquota_ir: Num
    iof: Num
    ir: Num


class PreviaResgateOut(BaseModel):
    ativo_id: int
    ticker: str
    data: date
    preco: Num
    preco_data: date | None
    preco_fonte: str
    quantidade: Num
    quantidade_disponivel: Num
    bruto: Num
    custo: Num
    rendimento: Num
    iof: Num
    ir: Num
    liquido: Num
    isento_ir: bool
    lotes: list[LoteResgateOut]
    avisos: list[str]


class ResgateIn(BaseModel):
    investidor_id: int = Field(gt=0)
    ativo_id: int = Field(gt=0)
    corretora_id: int | None = Field(default=None, gt=0)
    data: date
    quantidade: Decimal = Field(gt=0)
    preco: Decimal = Field(ge=0)
    ir: Decimal = Field(default=Decimal(0), ge=0)
    iof: Decimal = Field(default=Decimal(0), ge=0)
    taxas: Decimal = Field(default=Decimal(0), ge=0, description="Outras taxas além do IOF")
    observacao: str | None = Field(default=None, max_length=120)


class AjusteOperacaoIn(BaseModel):
    operacao_id: int = Field(gt=0)
    quantidade: Decimal = Field(gt=0, description="Quantidade sem sinal")
    preco: Decimal = Field(ge=0)


class ConferenciaIn(BaseModel):
    ajustes: list[AjusteOperacaoIn] = Field(min_length=1, max_length=500)


class PrecoTesouroOut(BaseModel):
    tipo: str
    vencimento: date
    data: date
    pu_compra: Num | None
    pu_venda: Num | None
    taxa_compra: Num | None
    taxa_venda: Num | None


class TituloTesouroOut(PrecoTesouroOut):
    nome: str
    codigo: str
    com_juros: bool
    ativo_id: int | None = None


class CatalogoTesouroOut(BaseModel):
    data_base: date
    atualizado_em: datetime | None
    titulos: list[TituloTesouroOut]


class PendenciaRendaFixaOut(BaseModel):
    tipo: Literal["VENCIMENTO", "CUPOM"]
    investidor_id: int
    ativo_id: int
    ticker: str
    nome: str | None
    data: date
    quantidade: Num
    preco_sugerido: Num | None
    valor_sugerido: Num | None
    ir_sugerido: Num | None
    descricao: str
    corretora_id: int | None = None


class SaldoRendaFixaOut(BaseModel):
    ativo_id: int
    ticker: str
    nome: str | None
    descricao: str
    calculado: bool
    quantidade: Num
    cota: Num | None
    saldo: Num | None
    ultima_atualizacao: date | None


class ItemSaldoIn(BaseModel):
    ativo_id: int = Field(gt=0)
    saldo: Decimal = Field(gt=0)


class SaldosIn(BaseModel):
    data: date
    itens: list[ItemSaldoIn] = Field(min_length=1, max_length=200)


