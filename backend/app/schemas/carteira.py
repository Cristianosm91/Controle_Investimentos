from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer, field_validator

T = TypeVar("T")

# Decimal no banco/cálculo, número no JSON (o front só exibe).
Num = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]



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


