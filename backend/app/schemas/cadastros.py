import re
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal, TypeVar

from pydantic import BaseModel, Field, PlainSerializer, field_validator, model_validator

from ..dominio import (
    INDEXADORES,
    MOEDAS,
    TIPOS_FII,
    TIPOS_TESOURO,
)
from .comum import _Saida

T = TypeVar("T")

# Decimal no banco/cálculo, número no JSON (o front só exibe).
Num = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]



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


