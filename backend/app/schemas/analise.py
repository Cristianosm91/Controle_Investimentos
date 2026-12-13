from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import BaseModel, Field, PlainSerializer, field_validator

from .comum import _Saida

T = TypeVar("T")

# Decimal no banco/cálculo, número no JSON (o front só exibe).
Num = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]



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


