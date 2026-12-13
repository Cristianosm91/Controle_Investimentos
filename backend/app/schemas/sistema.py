from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal, TypeVar

from pydantic import BaseModel, Field, PlainSerializer, field_validator

from .carteira import BackupOut
from .comum import _Saida

T = TypeVar("T")

# Decimal no banco/cálculo, número no JSON (o front só exibe).
Num = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]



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
