import re
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer, field_validator, model_validator

from .dominio import (
    APURACOES_IR,
    CATEGORIAS_IR,
    EVENTOS_CAIXA,
    EVENTOS_CAIXA_ENTRADA,
    EVENTOS_OPERACAO,
    EVENTOS_PROVENTO,
    GRUPOS_PREJUIZO,
    INDEXADORES,
    MOEDAS,
    MOEDAS_CRIPTO,
    TIPOS_FII,
    TIPOS_TESOURO,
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


# ---------- Grupos / Investidores / Corretoras ----------

class GrupoIn(BaseModel):
    nome: str = Field(min_length=1, max_length=60)


class GrupoOut(_Saida):
    id: int
    nome: str


class InvestidorIn(BaseModel):
    nome: str = Field(min_length=1, max_length=80)
    cpf: str | None = None
    grupo_id: int | None = None
    cor: str = Field(default="#2563eb", pattern=r"^#[0-9a-fA-F]{6}$")
    ativo: bool = True

    @field_validator("cpf")
    @classmethod
    def _cpf(cls, v: str | None) -> str | None:
        if not v:
            return None
        digitos = re.sub(r"\D", "", v)
        if len(digitos) != 11:
            raise ValueError("CPF deve ter 11 dígitos")
        return digitos


class InvestidorOut(_Saida):
    id: int
    nome: str
    cpf_mascarado: str | None
    grupo_id: int | None
    cor: str
    ativo: bool


class CorretoraIn(BaseModel):
    nome: str = Field(min_length=1, max_length=60)
    cnpj: str | None = Field(default=None, pattern=r"^\d{14}$")

    @field_validator("nome")
    @classmethod
    def _nome_corretora(cls, valor: str) -> str:
        valor = valor.strip()
        if not valor:
            raise ValueError("Informe o nome da corretora")
        return valor


class CorretoraUniaoIn(BaseModel):
    destino_id: int = Field(ge=1)


class CorretoraApelidoOut(_Saida):
    nome: str


class CorretoraOut(_Saida):
    id: int
    nome: str
    cnpj: str | None
    apelidos: list[CorretoraApelidoOut] = Field(default_factory=list)


# ---------- Ativos ----------

def _classificacao_exposicao(valor: str | None) -> str | None:
    """Classe de exposição/tipo de FII em maiúsculas; vazio = sem classificação manual."""
    return valor.strip().upper() or None if valor else None


def _validar_tipo_fii(valor: str | None) -> None:
    if valor is not None and valor not in TIPOS_FII:
        raise ValueError(f"Tipo de FII deve ser um de {tuple(TIPOS_FII)}")


class AtivoIn(BaseModel):
    ticker: str = Field(min_length=1, max_length=20)
    nome: str | None = None
    classe: str = Field(default="AÇÃO", max_length=20)
    setor: str | None = None
    subsetor: str | None = None
    moeda: str = "BRL"
    mercado: str | None = "BVMF"
    confirmar_correcao_moeda: bool = False
    cotacao_automatica: bool = True
    indexador: str | None = None
    indexador_pct: Decimal | None = Field(default=None, gt=0, description="Fração do índice (1 = 100%)")
    taxa_aa: Decimal | None = Field(default=None, gt=-1, description="Taxa adicional a.a. (fração)")
    data_base: date | None = None
    cnpj: str | None = None
    coingecko_id: str | None = Field(default=None, min_length=1, max_length=120, pattern=r"^[a-z0-9][a-z0-9-]*$")
    data_vencimento: date | None = None
    isento_ir: bool = False
    classe_exposicao: str | None = Field(default=None, max_length=20)
    tipo_fii: str | None = None
    tesouro_tipo: str | None = Field(default=None, max_length=60)
    liquidez_diaria: bool | None = None

    @field_validator("classe_exposicao", "tipo_fii")
    @classmethod
    def _exposicao(cls, v: str | None, info) -> str | None:
        v = _classificacao_exposicao(v)
        if info.field_name == "tipo_fii":
            _validar_tipo_fii(v)
        return v

    @field_validator("cnpj")
    @classmethod
    def _cnpj(cls, v: str | None) -> str | None:
        if not v:
            return None
        digitos = re.sub(r"\D", "", v)
        if len(digitos) != 14:
            raise ValueError("CNPJ deve ter 14 dígitos")
        return digitos

    @field_validator("ticker", "mercado", "classe", "indexador")
    @classmethod
    def _maiusculo(cls, v: str | None) -> str | None:
        return v.strip().upper() if v else v

    @field_validator("moeda")
    @classmethod
    def _moeda(cls, v: str) -> str:
        if v not in MOEDAS:
            raise ValueError(f"Moeda deve ser uma de {MOEDAS}")
        return v

    @model_validator(mode="after")
    def _renda_fixa(self) -> "AtivoIn":
        if self.coingecko_id is not None and self.classe != "CRIPTO":
            raise ValueError("Identificador CoinGecko só é permitido para CRIPTO")
        if self.tesouro_tipo is not None:
            if self.tesouro_tipo not in TIPOS_TESOURO:
                raise ValueError(f"Título do Tesouro deve ser um de {tuple(TIPOS_TESOURO)}")
            if self.cotacao_automatica or self.indexador is not None:
                raise ValueError("Título do Tesouro usa o preço oficial: sem cotação automática nem indexador")
            if self.data_vencimento is None:
                raise ValueError("Informe o vencimento do título do Tesouro")
        if self.indexador is None:
            self.indexador_pct = self.taxa_aa = self.data_base = None
            return self
        if self.indexador not in INDEXADORES:
            raise ValueError(f"Indexador deve ser um de {tuple(INDEXADORES)}")
        if self.cotacao_automatica:
            raise ValueError("Ativo com indexador não tem cotação automática")
        if self.data_base is None:
            raise ValueError("Informe a data-base (início do rendimento)")
        if self.indexador == "PRE" and not self.taxa_aa:
            raise ValueError("Ativo prefixado precisa de taxa a.a.")
        if self.indexador != "PRE" and self.indexador_pct is None:
            self.indexador_pct = Decimal(1)
        return self


class ClasseAtivoIn(BaseModel):
    classe: str | None = Field(default=None, min_length=1, max_length=20)
    mercado: Literal["BVMF", "NASDAQ", "NYSE", "NYSEARCA", "NYSEAMERICAN", "BATS"] | None = None
    moeda: Literal["BRL", "USD", "EUR"] | None = None
    confirmar_correcao_moeda: bool = False
    classe_exposicao: str | None = Field(default=None, max_length=20, description="Vazio = a própria classe")
    tipo_fii: str | None = Field(default=None, description="Vazio = inferido do setor/subsetor")
    setor: str | None = Field(default=None, max_length=80)
    subsetor: str | None = Field(default=None, max_length=80)

    @field_validator("classe_exposicao", "tipo_fii")
    @classmethod
    def _exposicao(cls, v: str | None, info) -> str | None:
        v = _classificacao_exposicao(v)
        if info.field_name == "tipo_fii":
            _validar_tipo_fii(v)
        return v

    @field_validator("classe")
    @classmethod
    def _classe(cls, valor: str | None) -> str:
        if valor is None:
            raise ValueError("Informe a classe do ativo")
        classe = valor.strip().upper()
        if not classe:
            raise ValueError("Informe a classe do ativo")
        return classe

    @model_validator(mode="after")
    def _campos(self) -> "ClasseAtivoIn":
        if not self.model_fields_set & {"classe", "mercado", "moeda", "classe_exposicao", "tipo_fii", "setor", "subsetor"}:
            raise ValueError("Informe a classe, bolsa, moeda, exposição, tipo de FII ou setor do ativo")
        return self


class AtivoOut(_Saida):
    id: int
    ticker: str
    nome: str | None
    classe: str
    setor: str | None
    subsetor: str | None
    moeda: str
    mercado: str | None
    cotacao_automatica: bool
    indexador: str | None = None
    indexador_pct: Num | None = None
    taxa_aa: Num | None = None
    data_base: date | None = None
    cnpj: str | None = None
    coingecko_id: str | None = None
    data_vencimento: date | None = None
    isento_ir: bool = False
    classe_exposicao: str | None = None
    tipo_fii: str | None = None
    tesouro_tipo: str | None = None
    liquidez_diaria: bool | None = None


class AtivoFiltroOut(_Saida):
    id: int
    ticker: str
    nome: str | None
    classe: str
    mercado_tipo: str | None


class CriptoIn(BaseModel):
    coingecko_id: str = Field(min_length=1, max_length=120, pattern=r"^[a-z0-9][a-z0-9-]*$")
    ticker: str = Field(min_length=1, max_length=20, pattern=r"^[A-Za-z0-9_-]+$")
    ativo_id: int | None = Field(default=None, gt=0)


class MoedaCriptoOut(BaseModel):
    id: str
    ticker: str
    nome: str


class ItemCriptoOut(BaseModel):
    ativo_id: int
    ticker: str
    nome: str | None
    coingecko_id: str | None
    preco_usd: Num | None
    preco_brl: Num | None
    market_cap_usd: Num | None
    variacao_24h: Num | None
    variacao_7d: Num | None
    variacao_30d: Num | None
    fonte: str | None
    atualizado_em: datetime | None
    quantidade: Num
    preco_medio_brl: Num
    investido_brl: Num
    mercado_brl: Num | None
    lucro_aberto_brl: Num | None
    preco_visualizacao: Num | None = None
    preco_medio_visualizacao: Num | None = None
    investido_visualizacao: Num | None = None
    mercado_visualizacao: Num | None = None
    lucro_aberto_visualizacao: Num | None = None


class PainelCriptoOut(BaseModel):
    itens: list[ItemCriptoOut]
    cambio_usd_brl: Num | None
    cambio_data: date | None
    avisos: list[str]
    moeda_visualizacao: str = "BRL"
    cambio_usd_visualizacao: Num | None = None
    cambio_data_visualizacao: date | None = None


class CambioCriptoMoedaOut(BaseModel):
    moeda: str
    cambio_brl: Num | None
    cambio_usd: Num | None
    data_moeda: date | None
    data_usd: date | None


class CambioCriptoOut(BaseModel):
    data_solicitada: date
    moedas: list[CambioCriptoMoedaOut]
    avisos: list[str]


class MesCriptoOut(BaseModel):
    investidor_id: int
    investidor: str
    competencia: date
    vendas_brl: Num
    ganhos_brl: Num | None
    perdas_brl: Num | None
    resultado_brl: Num | None
    limite_brl: Num
    saldo_limite_brl: Num
    acima_limite: bool


class MonitorCriptoOut(BaseModel):
    meses: list[MesCriptoOut]
    avisos: list[str]


class PontoCriptoOut(BaseModel):
    instante: datetime
    preco_usd: Num


class SaldoManualIn(BaseModel):
    data: date
    saldo: Decimal = Field(gt=0, description="Saldo total do ativo (todos os investidores) na moeda do ativo")


class CotaOut(BaseModel):
    ativo_id: int
    data: date
    cota: Num


# ---------- Configurações: estratégias, books, carteiras, parâmetros ----------

Fracao = Annotated[Decimal, Field(ge=0, le=1)]


class EstrategiaIn(BaseModel):
    nome: str = Field(min_length=1, max_length=60)
    peso: Fracao
    ordem: int = 0


class EstrategiaOut(_Saida):
    id: int
    nome: str
    peso: Num
    ordem: int


class BookIn(BaseModel):
    estrategia_id: int
    nome: str = Field(min_length=1, max_length=60)
    peso: Fracao
    ordem: int = 0
    classes: list[str] = Field(default_factory=list, description="Classes cujo book padrão é este")
    banda_inferior: Fracao | None = Field(default=None, description="Tolerância abaixo do alvo, em p.p. do portfólio")
    banda_superior: Fracao | None = Field(default=None, description="Tolerância acima do alvo, em p.p. do portfólio")

    @field_validator("classes")
    @classmethod
    def _classes(cls, v: list[str]) -> list[str]:
        return sorted({c.strip().upper() for c in v if c.strip()})


class BookOut(_Saida):
    id: int
    estrategia_id: int
    nome: str
    peso: Num
    ordem: int
    classes: list[str]
    banda_inferior: Num | None = None
    banda_superior: Num | None = None


class ExcecaoBookIn(BaseModel):
    book_id: int
    percentual: Annotated[Decimal, Field(gt=0, le=1)]


class ExcecaoBookOut(BaseModel):
    ativo_id: int
    ticker: str
    books: list[tuple[int, Num]]


class CarteiraAtivoIn(BaseModel):
    ativo_id: int
    peso: Fracao | None = Field(default=None, description="Peso-alvo dentro do book; vazio = divide o restante")
    preco_teto: Decimal | None = Field(default=None, gt=0)
    ranking: int | None = None
    entra_preco_teto: bool = True


class CarteiraAtivoOut(_Saida):
    ativo_id: int
    ticker: str
    peso: Num | None
    preco_teto: Num | None
    ranking: int | None
    entra_preco_teto: bool


class CarteiraIn(BaseModel):
    nome: str = Field(min_length=1, max_length=60)
    categoria: str | None = Field(default=None, max_length=30)
    ativa: bool = True
    ordem: int = 0
    ativos: list[CarteiraAtivoIn] = Field(default_factory=list)

    @model_validator(mode="after")
    def _unicos(self) -> "CarteiraIn":
        ids = [a.ativo_id for a in self.ativos]
        if len(ids) != len(set(ids)):
            raise ValueError("Ativo repetido na carteira")
        return self


class CarteiraOut(_Saida):
    id: int
    nome: str
    categoria: str | None
    ativa: bool
    ordem: int
    ativos: list[CarteiraAtivoOut]


class ParametrosIO(BaseModel):
    caixa_data_inicio: date | None = None
    caixa_no_portfolio: bool = False
    ir_ano_inicio: int | None = Field(default=None, ge=1990, le=2100)
    ir_bdr_como_acao: bool = False
    ir_daytrade_no_limite: bool = False
    ir_opcoes_no_limite: bool = False
    ir_outras_classes_no_limite: bool = False
    ir_subscricao_fii_isenta: bool = False
    alerta_desvio_pp: int | None = Field(default=5, ge=1, le=100)
    alerta_vencimento_dias: int | None = Field(default=30, ge=1, le=365)
    alerta_cotacao_dias: int | None = Field(default=5, ge=1, le=60)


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


# ---------- Carteira / Cotações ----------

class PosicaoOut(BaseModel):
    investidor_id: int | None
    ativo_id: int
    ticker: str
    nome: str | None
    classe: str
    setor: str | None
    subsetor: str | None
    moeda: str
    quantidade: Num
    preco_medio: Num
    custo: Num
    valor_investido: Num
    cotacao: Num | None
    cotacao_data: date | None
    cotacao_fonte: str | None
    variacao_dia_pct: Num | None
    valor_mercado: Num | None
    lucro_dia: Num | None
    lucro_aberto: Num | None
    lucro_realizado: Num
    lucro_daytrade: Num
    proventos: Num
    aluguel: Num
    proventos_12m: Num | None = None
    aluguel_12m: Num
    yoc_12m: Num | None = None
    tir_aa: float | None = None
    data_inicio: date | None
    book: str | None = None
    estrategia: str | None = None
    carteira: str | None = None
    data_encerramento: date | None = None
    classe_exposicao: str | None = None
    tipo_fii: str | None = None
    tipo_fii_inferido: bool = False


class PassoPrecoMedioOut(BaseModel):
    operacao_id: int
    investidor_id: int
    data: date
    evento: str
    daytrade: bool
    preco: Num
    cambio: Num
    quantidade: Num
    custo: Num
    lucro_realizado: Num
    quantidade_depois: Num
    custo_depois: Num
    preco_medio_depois: Num | None


class MemoriaPrecoMedioOut(BaseModel):
    ativo_id: int
    ticker: str
    moeda: str
    investidores: int
    quantidade: Num
    custo: Num
    preco_medio: Num | None
    passos: list[PassoPrecoMedioOut]


class SaldoCaixaOut(BaseModel):
    corretora_id: int | None
    corretora: str | None
    moeda: str
    movimentacoes: Num
    operacoes: Num
    proventos: Num
    saldo: Num
    saldo_brl: Num | None


class CaixaSaldosOut(BaseModel):
    integrado_desde: date | None
    total_brl: Num
    saldos: list[SaldoCaixaOut]


class ValorInvestidoOut(BaseModel):
    valor_investido: Num
    valor_investido_posicoes_abertas: Num


class GrupoAlocacaoOut(BaseModel):
    nome: str
    estrategia: str | None
    peso_alvo: Num
    peso_atual: Num
    valor_atual: Num
    valor_alvo: Num
    ajuste: Num
    banda_inferior: Num | None = None
    banda_superior: Num | None = None
    situacao: Literal["abaixo", "dentro", "acima"] | None = None


class ItemAlocacaoOut(BaseModel):
    ativo_id: int
    ticker: str
    nome: str | None
    classe: str
    moeda: str
    book: str
    carteira: str | None
    cotacao: Num | None
    preco_teto: Num | None
    acima_teto: bool
    peso_alvo: Num
    peso_atual: Num
    valor_atual: Num
    valor_alvo: Num
    ajuste: Num
    quantidade: Num | None


class CategoriaMetodologiaOut(BaseModel):
    nome: str
    valor_atual: Num
    peso_atual: Num
    peso_alvo: Num | None = None
    banda_inferior: Num | None = None
    banda_superior: Num | None = None
    situacao: Literal["abaixo", "dentro", "acima"] | None = None


Banda = Annotated[Decimal, Field(ge=0, le=1, max_digits=9, decimal_places=8)]


class CategoriaMetaMetodologiaIn(BaseModel):
    nome: str
    peso_alvo: Decimal = Field(ge=0, le=1, max_digits=9, decimal_places=8)
    banda_inferior: Banda | None = None
    banda_superior: Banda | None = None


class MetasMetodologiaIn(BaseModel):
    categorias: list[CategoriaMetaMetodologiaIn]


class CategoriaMetaMetodologiaOut(BaseModel):
    nome: str
    peso_alvo: Num | None
    banda_inferior: Num | None = None
    banda_superior: Num | None = None


class MetasMetodologiaOut(BaseModel):
    nome: str
    categorias: list[CategoriaMetaMetodologiaOut]


class MetodologiaAlocacaoOut(BaseModel):
    nome: str
    categorias: list[CategoriaMetodologiaOut]
    total_atual: Num
    peso_total: Num


class AlocacaoOut(BaseModel):
    total_atual: Num
    aporte: Num
    sobra: Num
    estrategias: list[GrupoAlocacaoOut]
    books: list[GrupoAlocacaoOut]
    ativos: list[ItemAlocacaoOut]
    metodologias: list[MetodologiaAlocacaoOut]
    avisos: list[str]


class AtualizacaoCotacoesOut(BaseModel):
    atualizados: dict[str, str]
    sem_cotacao: list[str]


class TarefaOut(BaseModel):
    nome: str
    descricao: str
    em_execucao: bool
    inicio: datetime | None
    fim: datetime | None
    sucesso: bool | None
    mensagem: str | None
    duracao_s: float | None
    proxima: datetime | None
    # "ok" | "parcial" (concluída com falhas de fonte) | "falha"; None = ainda não executada.
    status: Literal["ok", "parcial", "falha"] | None = None


class BackupOut(BaseModel):
    nome: str
    tipo: str
    tamanho: int
    criado_em: datetime


class BackupsOut(BaseModel):
    disponivel: bool
    motivo: str | None = None
    pasta: str | None = None
    itens: list[BackupOut] = []


class RestauracaoOut(BaseModel):
    restaurado: str
    revisao: str
    copia_anterior: str


class CelulaNumero(BaseModel):
    model_config = ConfigDict(extra="forbid")
    n: float = Field(allow_inf_nan=False)
    f: Literal["moeda", "percentual", "numero"] = "numero"
    moeda: Literal["R$", "US$", "€"] | None = None


class CelulaData(BaseModel):
    model_config = ConfigDict(extra="forbid")
    d: date


CelulaExportacao = CelulaNumero | CelulaData | Annotated[str, Field(max_length=2000)] | None


class AbaExportacao(BaseModel):
    titulo: str = Field(min_length=1, max_length=120)
    colunas: list[Annotated[str, Field(max_length=200)]] = Field(max_length=200)
    linhas: list[list[CelulaExportacao]] = Field(max_length=100_000)


class ExportacaoIn(BaseModel):
    nome: str = Field(min_length=1, max_length=60, pattern=r"^[\w\- ]+$")
    abas: list[AbaExportacao] = Field(min_length=1, max_length=30)


class LinhaExtratoOut(BaseModel):
    numero: int
    descricao: str
    data: date | None
    ticker: str | None
    tipo: str
    evento: str | None
    quantidade: Num
    preco: Num
    valor: Num
    moeda: str
    campos: dict[str, str] = Field(default_factory=dict)
    instituicao: str | None
    daytrade: bool
    status: Literal["novo", "duplicado", "verificar", "ignorado"]
    motivo: str | None


class ComparacaoExtratoOut(BaseModel):
    ticker: str
    data: date
    evento: str
    tipo: Literal["OPERACAO", "PROVENTO"]
    status: Literal["duplicado", "verificar"]
    moeda: str | None
    quantidade_extrato: Num | None
    quantidade_existente: Num | None
    diferenca_quantidade: Num | None
    valor_extrato: Num | None
    valor_existente: Num | None
    diferenca_valor: Num | None
    observacao: str


class PreviaExtratoOut(BaseModel):
    relatorio: Literal["NEGOCIACAO", "MOVIMENTACAO", "PROVENTOS", "PLANILHA_OPERACOES", "PLANILHA_PROVENTOS"]
    linhas: list[LinhaExtratoOut]
    ativos_novos: dict[str, str]
    corretoras_novas: list[str]
    comparacoes: list[ComparacaoExtratoOut] = Field(default_factory=list)


class ResultadoExtratoOut(BaseModel):
    operacoes: int
    proventos: int
    ativos_criados: list[str]
    corretoras_criadas: list[str]
    lote_id: int | None = None


class TotaisAluguelOut(BaseModel):
    bruto: Num
    taxas: Num
    irrf: Num
    liquido: Num


class AluguelAtivoOut(TotaisAluguelOut):
    ticker: str
    lancamentos: int
    ultimo: date


class AluguelMesOut(TotaisAluguelOut):
    mes: str


class ResumoAluguelOut(BaseModel):
    anos: list[int]
    totais: TotaisAluguelOut
    lancamentos: int
    por_ativo: list[AluguelAtivoOut]
    por_mes: list[AluguelMesOut]


class ItemAluguelOut(BaseModel):
    data: date
    ticker: str | None
    raiz: str
    valor: Num
    taxas: Num
    irrf: Num
    linhas: list[int]
    status: Literal["novo", "duplicado", "verificar", "sem_ativo"]
    motivo: str | None
    hash: str


class ResultadoAluguelOut(BaseModel):
    gravados: int
    lote_id: int | None = None


class FonteFundamentosOut(BaseModel):
    id: str
    nome: str
    disponivel: bool
    motivo: str | None


class FundamentoOut(BaseModel):
    ticker: str
    classe: str
    data_ref: date
    fonte: str
    preco_lucro: Num | None
    preco_valor_patrimonial: Num | None
    dividend_yield: Num | None
    psr: Num | None
    roe: Num | None
    roic: Num | None
    margem_bruta: Num | None
    margem_ebit: Num | None
    margem_liquida: Num | None
    liquidez_corrente: Num | None
    liquidez_media_2m: Num | None
    patrimonio_liquido: Num | None
    valor_mercado: Num | None
    divida_liquida_patrimonio: Num | None
    crescimento_receita_5a: Num | None
    segmento_fii: str | None
    fii_dividendos_meses_12m: int | None
    fii_dividend_yield_2a: Num | None
    fii_dividendos_meses_2a: int | None
    fii_ffo_yield: Num | None
    fii_liquidez: Num | None
    fii_area_m2: Num | None
    fii_preco_m2: Num | None
    fii_numero_imoveis: int | None
    fii_numero_unidades: int | None


class RadarOut(BaseModel):
    ativo_id: int
    ticker: str
    nome: str | None
    classe: str
    moeda: str
    tem_posicao: bool
    cotacao: Num | None
    cotacao_data: date | None
    cotacao_fonte: str | None
    variacao_1d_pct: Num | None
    variacao_7d_pct: Num | None
    variacao_14d_pct: Num | None
    drawdown_60d_pct: Num | None
    minimo_52s: Num | None
    maximo_52s: Num | None
    preco_teto_graham: Num | None
    upside_graham_pct: Num | None
    preco_lucro: Num | None
    preco_valor_patrimonial: Num | None
    dividend_yield: Num | None
    roe: Num | None
    roic: Num | None
    fii_ffo_yield: Num | None
    data_ref_fundamentos: date | None
    yoc_12m: Num | None
    preco_alvo: Num | None = None
    atingiu_alvo: bool = False


class PrecoAlvoIn(BaseModel):
    preco_alvo: Decimal | None = Field(default=None, gt=0)


class RadarNovoIn(BaseModel):
    ticker: str = Field(pattern=r"^[A-Z0-9]{4,16}$")
    classe: Literal["AÇÃO", "FII", "FIAGRO"] = "AÇÃO"

    @field_validator("ticker", mode="before")
    @classmethod
    def _ticker(cls, valor: str) -> str:
        return valor.strip().upper()


# ---------- Status do ativo ----------

class ParcelaLucroOut(BaseModel):
    categoria: Literal["aberto", "swing", "daytrade", "proventos"]
    rotulo: str
    valor: Num | None


class EventoStatusOut(BaseModel):
    id: int
    ativo_id: int
    ticker: str
    data: date
    tipo: Literal["operacao", "provento"]
    evento: str
    rotulo: str
    investidor_id: int
    quantidade: Num | None
    preco: Num | None
    valor_brl: Num | None
    moeda: str
    daytrade: bool
    participacao: Num


class StatusAtivoOut(BaseModel):
    escopo: Literal["ativo", "carteira", "book"]
    escopo_id: int
    nome: str
    ativos: int
    investido: Num
    mercado: Num | None
    lucro_aberto: Num | None
    lucro_swing: Num
    lucro_daytrade: Num
    proventos_total: Num
    proventos_12m: Num
    yoc_12m: Num | None
    lucro_total: Num | None
    distribuicao: list[ParcelaLucroOut]
    total_eventos: int
    eventos: list[EventoStatusOut]
    limite: int
    deslocamento: int


# ---------- Valuation ----------

class PremissasValuationIn(BaseModel):
    lpa: Decimal | None = None
    vpa: Decimal | None = None
    dividendo_anual: Decimal | None = None
    roe: Decimal | None = None
    payout: Decimal | None = None
    g: Decimal | None = None
    ke: Decimal | None = None
    pl_historico: Decimal | None = None
    pl_setor: Decimal | None = None
    fcfe_1: Decimal | None = None
    fcfe_2: Decimal | None = None
    fcfe_3: Decimal | None = None
    fcfe_4: Decimal | None = None
    fcfe_5: Decimal | None = None

    @field_validator("*")
    @classmethod
    def _finito(cls, valor: Decimal | None) -> Decimal | None:
        if valor is not None and not valor.is_finite():
            raise ValueError("Premissas devem ser números finitos")
        return valor


class PremissasValuationOut(_Saida):
    lpa: Num | None
    vpa: Num | None
    dividendo_anual: Num | None
    roe: Num | None
    payout: Num | None
    g: Num | None
    ke: Num | None
    pl_historico: Num | None
    pl_setor: Num | None
    fcfe_1: Num | None
    fcfe_2: Num | None
    fcfe_3: Num | None
    fcfe_4: Num | None
    fcfe_5: Num | None


class BuscaPremissasValuationOut(BaseModel):
    premissas: PremissasValuationOut
    avisos: list[str]


class ModeloValuationOut(BaseModel):
    id: Literal["graham", "bazin", "dcf_fcfe", "gordon", "pl_historico", "pl_setor", "pvp_justificado"]
    rotulo: str
    preco_justo: Num | None
    motivo: str | None


class AnaliseValuationOut(BaseModel):
    modelos_disponiveis: int
    total_modelos: int
    preco_mediano: Num | None
    upside_mediano: Num | None


class MesValuationOut(BaseModel):
    data: date
    investido: Num
    mercado: Num
    fluxo: Num
    twr: Num
    twr_acumulado: Num
    sem_cotacao: bool


class RentabilidadeValuationOut(BaseModel):
    data_referencia: date | None
    tir_aa: Num | None
    tir_am: Num | None
    twr_acumulado: Num | None
    meses: list[MesValuationOut]


class ValuationOut(BaseModel):
    ativo_id: int
    ticker: str
    nome: str | None
    classe: str
    moeda: str
    cotacao: Num | None
    cotacao_data: date | None
    cotacao_fonte: str | None
    fundamento_data: date | None
    fundamento_fonte: str | None
    premissas_salvas_em: datetime | None
    premissas: PremissasValuationOut
    modelos: list[ModeloValuationOut]
    analise: AnaliseValuationOut
    rentabilidade: RentabilidadeValuationOut


class ValuationAtivoIn(BaseModel):
    ticker: str = Field(pattern=r"^[A-Z0-9]{4,16}$")
    classe: Literal["AÇÃO", "FII", "FIAGRO"] = "AÇÃO"

    @field_validator("ticker", mode="before")
    @classmethod
    def _ticker(cls, valor: str) -> str:
        return valor.strip().upper()


class ValuationAtivoOut(BaseModel):
    ativo_id: int
    ticker: str
    criado: bool
    avisos: list[str]


class ModelosHistoricoValuationOut(BaseModel):
    graham: Num | None
    bazin: Num | None
    dcf_fcfe: Num | None
    gordon: Num | None
    pl_historico: Num | None
    pl_setor: Num | None
    pvp_justificado: Num | None


class CalculoValuationOut(BaseModel):
    calculado_em: datetime
    cotacao: Num | None
    preco_mediano: Num | None
    upside: Num | None
    modelos_disponiveis: int
    modelos: ModelosHistoricoValuationOut
    premissas: PremissasValuationOut


class HistoricoValuationOut(BaseModel):
    ativo_id: int
    ticker: str
    nome: str | None
    classe: str
    moeda: str
    cotacao: Num | None
    cotacao_data: date | None
    upside_atual: Num | None
    calculos: list[CalculoValuationOut]


class Pagina(BaseModel, Generic[T]):
    total: int
    itens: list[T]


# ---------- Rentabilidade ----------

class MesRentabilidadeOut(BaseModel):
    data: date
    investido: Num
    mercado: Num
    proventos: Num
    aluguel: Num
    lucro_trades: Num
    lucro_daytrade: Num
    fluxo: Num
    lucro: Num
    twr: Num
    twr_acumulado: Num
    retorno_simples: Num | None
    tir_am: Num | None
    sem_cotacao: int
    ibov: Num | None
    ifix: Num | None
    cdi: Num | None
    ipca: Num | None
    ibov_acumulado: Num | None
    ifix_acumulado: Num | None
    cdi_acumulado: Num | None
    ipca_acumulado: Num | None
    real_acumulado: Num | None = None


class JanelaOut(BaseModel):
    """Rentabilidade acumulada em uma janela (mês, ano, 12 meses, desde o início)."""

    nome: str
    inicio: date
    twr: Num | None
    ibov: Num | None
    ifix: Num | None
    cdi: Num | None
    ipca: Num | None
    real: Num | None = None  # TWR descontada a inflação: (1 + twr) / (1 + ipca) - 1


class ResumoOut(BaseModel):
    data_referencia: date | None
    patrimonio: Num
    investido: Num
    lucro_aberto: Num
    lucro_realizado: Num
    proventos_total: Num
    aluguel_total: Num
    proventos_12m: Num
    yoc_12m: Num | None
    tir_aa: float | None
    tir_am: float | None
    janelas: list[JanelaOut]
    proventos_mensais: list[tuple[date, Num]]


class ContaPeriodoOut(BaseModel):
    """Conta do dinheiro do período, pelo fluxo de caixa."""

    inicio: date
    fim: date
    patrimonio_inicial: Num
    patrimonio_final: Num
    compras: Num
    vendas: Num
    amortizacoes: Num
    transferencias: Num
    proventos: Num
    aluguel: Num
    aporte_liquido: Num
    capital_aplicado: Num
    resultado: Num
    valorizacao: Num
    retorno_simples: Num | None
    crescimento_patrimonio: Num | None


class RiscoOut(BaseModel):
    meses: int
    volatilidade_aa: Num | None
    sharpe: Num | None
    meses_sharpe: int
    drawdown_maximo: Num | None
    drawdown_pico: date | None
    drawdown_vale: date | None
    drawdown_atual: Num | None


class AnaliseRentabilidadeOut(BaseModel):
    meses: int
    conta: ContaPeriodoOut
    twr: Num | None
    twr_aa: Num | None
    tir_aa: float | None
    cdi: Num | None
    ibov: Num | None
    ipca: Num | None
    risco: RiscoOut
    explicacao: list[str]
    meses_sem_cotacao: int


class MatrizProventosOut(BaseModel):
    titulo_linhas: str
    linhas: list[str]
    valores: list[list[Num]]  # linhas x 12 meses
    totais_linha: list[Num]
    totais_mes: list[Num]
    total: Num


# ---------- Imposto de renda ----------

class RegraFiscalIn(BaseModel):
    categoria: str
    vigencia_inicio: date
    vigencia_fim: date | None = None
    aliquota: Fracao
    limite_isencao: Decimal | None = Field(default=None, ge=0)
    apuracao: str = "MENSAL"
    observacao: str | None = Field(default=None, max_length=200)

    @model_validator(mode="after")
    def _validar(self) -> "RegraFiscalIn":
        if self.categoria not in CATEGORIAS_IR:
            raise ValueError(f"Categoria deve ser uma de {tuple(CATEGORIAS_IR)}")
        if self.apuracao not in APURACOES_IR:
            raise ValueError(f"Apuração deve ser uma de {APURACOES_IR}")
        if self.vigencia_fim and self.vigencia_fim < self.vigencia_inicio:
            raise ValueError("Fim da vigência anterior ao início")
        return self


class RegraFiscalOut(_Saida):
    id: int
    categoria: str
    vigencia_inicio: date
    vigencia_fim: date | None
    aliquota: Num
    limite_isencao: Num | None
    apuracao: str
    observacao: str | None


class PrejuizoInicialIO(BaseModel):
    grupo: str
    valor: Num = Field(ge=0)

    @field_validator("grupo")
    @classmethod
    def _grupo(cls, v: str) -> str:
        if v not in GRUPOS_PREJUIZO:
            raise ValueError(f"Grupo deve ser um de {tuple(GRUPOS_PREJUIZO)}")
        return v


class DarfPagoIn(BaseModel):
    investidor_id: int
    competencia: date
    data_pagamento: date
    valor: Decimal = Field(gt=0)

    @field_validator("competencia")
    @classmethod
    def _primeiro_dia(cls, v: date) -> date:
        return v.replace(day=1)


class DarfPagoOut(_Saida):
    id: int
    investidor_id: int
    competencia: date
    data_pagamento: date
    valor: Num


class CategoriaMesOut(BaseModel):
    categoria: str
    vendas: Num
    lucro: Num
    lucro_liquido: Num
    irrf: Num
    isento: bool
    base: Num
    aliquota: Num | None
    imposto: Num


class MesIROut(BaseModel):
    competencia: date
    categorias: list[CategoriaMesOut]
    prejuizo: dict[str, Num]
    imposto: Num
    irrf: Num
    irrf_compensado: Num
    irrf_saldo: Num
    darf_mes: Num
    darf_anterior: Num
    darf: Num
    darf_transportado: Num
    pago: Num
    saldo: Num


class AnoExteriorOut(BaseModel):
    ano: int
    vendas: Num
    lucro: Num
    dividendos: Num
    imposto_pago_exterior: Num
    base: Num
    imposto: Num
    prejuizo: Num
    regimes: list[str]


class ApuracaoIROut(BaseModel):
    anos: list[int]
    meses: list[MesIROut]
    exterior: list[AnoExteriorOut]
    nao_apurados: list[str]


class BemDireitoOut(BaseModel):
    ativo_id: int
    ticker: str
    nome: str | None
    cnpj: str | None
    tipo: str
    quantidade: Num
    custo_anterior: Num
    custo_atual: Num
    discriminacao: str


class RendimentoOut(BaseModel):
    ficha: str
    tipo: str
    ativo_id: int | None
    ticker: str | None
    cnpj: str | None
    valor: Num
    irrf: Num


class DirpfOut(BaseModel):
    ano: int
    bens: list[BemDireitoOut]
    rendimentos: list[RendimentoOut]
    meses: list[MesIROut]
    prejuizo_final: dict[str, Num]
    irrf_saldo_final: Num
    exterior: AnoExteriorOut | None
    avisos: list[str]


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


# ---------- Agenda e projeção de proventos ----------

class ProventoAgendaOut(BaseModel):
    id: int
    investidor_id: int
    ticker: str
    evento: str
    data_com: date | None
    data_pagamento: date
    liquido: Num


class MesProjecaoOut(BaseModel):
    mes: date
    confirmado: Num
    estimado: Num


class AtivoProjecaoOut(BaseModel):
    ativo_id: int
    ticker: str
    classe: str
    confirmado: Num
    estimado: Num
    total: Num
    yoc: Num | None


class AgendaProventosOut(BaseModel):
    a_receber: list[ProventoAgendaOut]
    total_a_receber: Num
    meses: list[MesProjecaoOut]
    por_ativo: list[AtivoProjecaoOut]
    total_12m: Num
    total_recebido_12m: Num
    media_mensal: Num
    yoc_atual: Num | None
    yoc_projetado: Num | None


# ---------- Lotes de importação ----------

class LoteImportacaoOut(_Saida):
    id: int
    tipo: str
    arquivo: str | None
    investidor_id: int | None
    criado_em: datetime
    desfeito_em: datetime | None
    operacoes: int
    proventos: int
    caixa: int


class HistoricoLancamentoOut(BaseModel):
    id: int
    entidade: Literal["operacao", "provento", "movcaixa"]
    registro_id: int
    acao: Literal["criado", "alterado", "excluido"]
    investidor_id: int | None
    ativo_id: int | None
    ocorrido_em: datetime
    anterior: dict[str, object] | None
    novo: dict[str, object] | None


class DesfazerLoteOut(BaseModel):
    operacoes: int
    proventos: int
    caixa: int


# ---------- Qualidade dos dados ----------

class VerificacaoOut(BaseModel):
    codigo: str
    titulo: str
    severidade: Literal["erro", "aviso", "info"]
    descricao: str
    link: str | None
    itens: list[str]
    fingerprint: str = ""
    operacao_ids: list[int] = []
    provento_ids: list[int] = []
    caixa_ids: list[int] = []
    ativo_ids: list[int] = []
    investidor_ids: list[int] = []
    status: Literal["aberto", "tratado", "resolvido"] = "aberto"
    tratado_em: str | None = None


# ---------- Exposição ----------

class ExposicaoCorretoraOut(BaseModel):
    corretora: str
    valor: Num
    ativos: int


# ---------- Alertas ----------

class AlertaOut(BaseModel):
    codigo: str
    severidade: Literal["alta", "media", "info"]
    titulo: str
    detalhe: str
    link: str | None


# ---------- Metas ----------

TipoMeta = Literal["PATRIMONIO", "RENDA"]


class MetaIn(BaseModel):
    nome: str = Field(min_length=1, max_length=80)
    tipo: TipoMeta = "PATRIMONIO"
    valor_alvo: Decimal = Field(gt=0)
    data_alvo: date
    aporte_mensal: Decimal = Field(default=Decimal(0), ge=0)
    rentabilidade_aa: Decimal = Field(default=Decimal("0.04"), gt=-0.5, le=1, description="Taxa real a.a. (fração)")
    rendimento_aa: Decimal | None = Field(default=None, gt=0, le=1, description="Dividend yield a.a. (fração)")
    investidores: list[int] | None = None

    @field_validator("data_alvo")
    @classmethod
    def _futura(cls, v: date) -> date:
        if v <= date.today():
            raise ValueError("A data-alvo deve ser futura")
        return v


class PontoMetaOut(BaseModel):
    mes: date
    pessimista: Num
    base: Num
    otimista: Num


class MetaOut(BaseModel):
    id: int
    nome: str
    tipo: TipoMeta
    valor_alvo: Num
    data_alvo: date
    aporte_mensal: Num
    rentabilidade_aa: Num
    rendimento_aa: Num | None
    investidores: list[int] | None
    valor_atual: Num
    progresso: Num
    meses_restantes: int
    projetado_pessimista: Num
    projetado_base: Num
    projetado_otimista: Num
    atinge: bool
    data_estimada: date | None
    aporte_necessario: Num
    rendimento_usado: Num | None
    serie: list[PontoMetaOut]


class BackupGeradoOut(BackupOut):
    # Falha não fatal ao copiar para a pasta secundária (INVESTHUB_BACKUP_COPIA_DIR).
    aviso_copia: str | None = None


class InvestidorRefOut(BaseModel):
    id: int
    nome: str


class ExclusaoInvestidorResumoOut(BaseModel):
    investidor: InvestidorRefOut
    contagens: dict[str, int]
    backup_disponivel: bool


class ExclusaoInvestidorOut(BaseModel):
    backup: str
    removidos: dict[str, int]
