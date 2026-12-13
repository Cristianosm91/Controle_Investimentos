from datetime import date
from decimal import Decimal
from typing import Annotated, TypeVar

from pydantic import BaseModel, Field, PlainSerializer, model_validator

from ..dominio import (
    EVENTOS_CAIXA,
    EVENTOS_CAIXA_ENTRADA,
    EVENTOS_PROVENTO,
    MOEDAS,
    MOEDAS_CRIPTO,
)
from .comum import _Saida, _validar_evento_operacao, _validar_moeda

T = TypeVar("T")

# Decimal no banco/cálculo, número no JSON (o front só exibe).
Num = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]



# ---------- Operações ----------

class OperacaoIn(BaseModel):
    investidor_id: int
    ativo_id: int
    corretora_id: int | None = None
    data: date
    evento: str
    quantidade: Decimal
    preco: Decimal = Decimal(0)
    taxas: Decimal = Field(default=Decimal(0), ge=0)
    irrf: Decimal = Field(default=Decimal(0), ge=0)
    moeda: str = "BRL"
    cambio: Decimal = Field(default=Decimal(1), gt=0, description="PTAX da data para BRL")
    daytrade: bool = False
    observacao: str | None = Field(default=None, max_length=200)

    @model_validator(mode="after")
    def _sinais(self) -> "OperacaoIn":
        _validar_moeda(self.moeda, self.cambio)
        _validar_evento_operacao(self.evento, self.quantidade, self.preco)
        if self.daytrade and self.evento not in ("C", "V"):
            raise ValueError("Day trade só aceita compra (C) e venda (V)")
        return self


class CriptoOperacaoIn(BaseModel):
    investidor_id: int
    ativo_id: int
    corretora_id: int | None = None
    data: date
    evento: str
    quantidade: Decimal
    preco: Decimal = Decimal(0)
    taxas: Decimal = Field(default=Decimal(0), ge=0)
    irrf: Decimal = Field(default=Decimal(0), ge=0)
    moeda: str
    daytrade: bool = False
    observacao: str | None = Field(default=None, max_length=200)
    valor_original: Decimal | None = Field(default=None, gt=0)
    cambio_usd: Decimal | None = Field(default=None, gt=0)
    cambio_usd_manual: bool = False
    taxas_moeda: str | None = None
    taxas_cambio_usd: Decimal | None = Field(default=None, gt=0)
    taxas_cambio_usd_manual: bool = False

    @model_validator(mode="after")
    def _validar(self) -> "CriptoOperacaoIn":
        if self.moeda not in MOEDAS_CRIPTO:
            raise ValueError(f"Moeda de cripto deve ser uma de {MOEDAS_CRIPTO}")
        if self.taxas_moeda is None:
            self.taxas_moeda = self.moeda
        if self.taxas_moeda not in MOEDAS_CRIPTO:
            raise ValueError(f"Moeda das taxas de cripto deve ser uma de {MOEDAS_CRIPTO}")
        _validar_evento_operacao(self.evento, self.quantidade, self.preco)
        if self.evento in ("C", "V") and self.valor_original is None:
            raise ValueError("Informe o valor total original da operação de cripto")
        if self.cambio_usd_manual and self.cambio_usd is None:
            raise ValueError("Informe a taxa manual da moeda da operação para USD")
        if self.taxas_cambio_usd_manual and self.taxas_cambio_usd is None:
            raise ValueError("Informe a taxa manual da moeda das taxas para USD")
        if self.daytrade and self.evento not in ("C", "V"):
            raise ValueError("Day trade só aceita compra (C) e venda (V)")
        return self


class CriptoTrocaTickerIn(BaseModel):
    investidor_id: int = Field(gt=0)
    ativo_origem_id: int = Field(gt=0)
    ativo_destino_id: int = Field(gt=0)
    corretora_id: int | None = Field(default=None, gt=0)
    data: date
    quantidade_origem: Decimal = Field(gt=0)
    quantidade_destino: Decimal = Field(gt=0)
    preco_origem: Decimal = Field(ge=0)
    taxas: Decimal = Field(default=Decimal(0), ge=0)
    irrf: Decimal = Field(default=Decimal(0), ge=0)
    moeda: str
    cambio_usd: Decimal | None = Field(default=None, gt=0)
    cambio_usd_manual: bool = False
    taxas_moeda: str | None = None
    taxas_cambio_usd: Decimal | None = Field(default=None, gt=0)
    taxas_cambio_usd_manual: bool = False
    observacao: str | None = Field(default=None, max_length=120)

    @model_validator(mode="after")
    def _validar(self) -> "CriptoTrocaTickerIn":
        if self.ativo_origem_id == self.ativo_destino_id:
            raise ValueError("Origem e destino devem ser ativos diferentes")
        if self.moeda not in MOEDAS_CRIPTO:
            raise ValueError(f"Moeda de cripto deve ser uma de {MOEDAS_CRIPTO}")
        if self.taxas_moeda is None:
            self.taxas_moeda = self.moeda
        if self.taxas_moeda not in MOEDAS_CRIPTO:
            raise ValueError(f"Moeda das taxas de cripto deve ser uma de {MOEDAS_CRIPTO}")
        if self.cambio_usd_manual and self.cambio_usd is None:
            raise ValueError("Informe a taxa manual da moeda da operação para USD")
        if self.taxas_cambio_usd_manual and self.taxas_cambio_usd is None:
            raise ValueError("Informe a taxa manual da moeda das taxas para USD")
        return self


class TrocaTickerIn(BaseModel):
    investidor_id: int = Field(gt=0)
    ativo_origem_id: int = Field(gt=0)
    ativo_destino_id: int = Field(gt=0)
    corretora_id: int | None = Field(default=None, gt=0)
    data: date
    quantidade_origem: Decimal = Field(gt=0)
    quantidade_destino: Decimal = Field(gt=0)
    preco_origem: Decimal = Field(ge=0)
    taxas: Decimal = Field(default=Decimal(0), ge=0)
    irrf: Decimal = Field(default=Decimal(0), ge=0)
    moeda: str = "BRL"
    cambio: Decimal = Field(default=Decimal(1), gt=0)
    observacao: str | None = Field(default=None, max_length=120)

    @model_validator(mode="after")
    def _validar(self) -> "TrocaTickerIn":
        if self.ativo_origem_id == self.ativo_destino_id:
            raise ValueError("Origem e destino devem ser ativos diferentes")
        _validar_moeda(self.moeda, self.cambio)
        return self


class VinculoTransferenciaIn(BaseModel):
    operacao_id: int = Field(gt=0)


class ConciliacaoPosicaoIn(BaseModel):
    investidor_id: int = Field(gt=0)
    ativo_id: int = Field(gt=0)
    data_referencia: date
    quantidade_informada: Decimal = Field(ge=0)
    custo_informado: Decimal = Field(ge=0)


class OperacaoConciliacaoOut(_Saida):
    id: int
    data: date
    evento: str
    quantidade: Num
    preco: Num
    taxas: Num
    irrf: Num
    moeda: str
    cambio: Num
    origem: str
    observacao: str | None


class ConciliacaoPosicaoOut(_Saida):
    ticker: str
    data_referencia: date
    quantidade_informada: Num
    custo_informado: Num
    preco_medio_informado: Num | None
    quantidade_calculada: Num
    custo_calculado: Num
    preco_medio_calculado: Num | None
    diferenca_quantidade: Num
    diferenca_custo: Num
    diferenca_preco_medio: Num | None
    operacoes_total: int
    operacoes: list[OperacaoConciliacaoOut]


class OperacaoOut(_Saida):
    id: int
    investidor_id: int
    ativo_id: int
    ticker: str
    corretora_id: int | None
    corretora: str | None
    data: date
    evento: str
    quantidade: Num
    preco: Num
    taxas: Num
    irrf: Num
    moeda: str
    cambio: Num
    cripto_valor_original: Num | None = None
    cripto_cambio_usd: Num | None = None
    cripto_cambio_usd_data_moeda: date | None = None
    cripto_cambio_usd_data_usd: date | None = None
    cripto_cambio_usd_fonte: str | None = None
    cripto_valor_usd: Num | None = None
    taxas_moeda: str | None = None
    taxas_cambio_brl: Num | None = None
    taxas_cambio_usd: Num | None = None
    taxas_cambio_usd_data_moeda: date | None = None
    taxas_cambio_usd_data_usd: date | None = None
    taxas_cambio_usd_fonte: str | None = None
    taxas_valor_usd: Num | None = None
    daytrade: bool
    observacao: str | None
    origem: str
    transferencia_pareada_id: int | None = None
    ticker_transferencia: str | None = None


# ---------- Proventos ----------

class ProventoIn(BaseModel):
    investidor_id: int
    ativo_id: int
    corretora_id: int | None = None
    data_pagamento: date
    data_com: date | None = None
    evento: str
    valor: Decimal = Field(gt=0)
    irrf: Decimal = Field(default=Decimal(0), ge=0)
    taxas: Decimal = Field(default=Decimal(0), ge=0)
    moeda: str = "BRL"
    cambio: Decimal = Field(default=Decimal(1), gt=0)
    observacao: str | None = Field(default=None, max_length=200)

    @model_validator(mode="after")
    def _validar(self) -> "ProventoIn":
        if self.evento not in EVENTOS_PROVENTO:
            raise ValueError(f"Evento inválido: {self.evento}")
        _validar_moeda(self.moeda, self.cambio)
        return self


class ProventoOut(_Saida):
    id: int
    investidor_id: int
    ativo_id: int
    ticker: str
    corretora_id: int | None
    corretora: str | None
    data_pagamento: date
    data_com: date | None
    evento: str
    valor: Num
    irrf: Num
    taxas: Num
    moeda: str
    cambio: Num
    observacao: str | None


# ---------- Caixa ----------

class MovCaixaIn(BaseModel):
    investidor_id: int
    corretora_id: int | None = None
    data: date
    evento: str
    valor: Decimal = Field(description="Entrada > 0 (aporte/crédito); saída < 0 (saque/débito)")
    moeda: str = "BRL"
    observacao: str | None = Field(default=None, max_length=200)

    @model_validator(mode="after")
    def _validar(self) -> "MovCaixaIn":
        if self.evento not in EVENTOS_CAIXA:
            raise ValueError(f"Evento inválido: {self.evento}")
        if self.moeda not in MOEDAS:
            raise ValueError(f"Moeda deve ser uma de {MOEDAS}")
        entrada = self.evento in EVENTOS_CAIXA_ENTRADA
        if self.valor == 0 or (self.valor > 0) != entrada:
            raise ValueError(f"Valor deve ser {'positivo' if entrada else 'negativo'} para {self.evento}")
        return self


class MovCaixaOut(_Saida):
    id: int
    investidor_id: int
    corretora_id: int | None
    corretora: str | None
    data: date
    evento: str
    valor: Num
    moeda: str
    observacao: str | None
    origem: str


# ---------- Câmbio ----------

class PtaxOut(BaseModel):
    moeda: str
    data_solicitada: date
    data_cotacao: date
    compra: Num
    venda: Num
    fonte: str


