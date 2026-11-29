"""Exposição real do ativo: classe considerada na alocação e tipo de FII (papel, tijolo...).

A classe cadastrada continua valendo para IR, filtros e relatórios; a classe de exposição só muda
em que book/categoria de alocação o ativo é contado (ex.: um ETF de renda fixa conta como R.FIXA).
"""

import unicodedata

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..dominio import TIPOS_FII
from ..models import Ativo, Fundamento

# Palavras do setor/subsetor (sem acento, minúsculas) que indicam o tipo; a primeira que casar vale.
_PALAVRAS_TIPO = (
    ("FOF", ("fundo de fundos", "fundos de fundos", "fof")),
    ("HIBRIDO", ("hibrido",)),
    ("DESENVOLVIMENTO", ("desenvolvimento",)),
    ("PAPEL", ("papel", "recebiveis", "titulos e val", "titulos e valores", "cri")),
    (
        "TIJOLO",
        (
            "tijolo", "lajes", "escritorio", "shopping", "logistic", "galpo", "galpa", "industrial", "hospital",
            "hotel", "residencial", "agencia", "educacional", "varejo", "renda urbana", "imoveis",
        ),
    ),
)


def classe_alocacao(ativo: Ativo) -> str:
    return ativo.classe_exposicao or ativo.classe


def _sem_acento(texto: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", texto) if not unicodedata.combining(c)).lower()


def inferir_tipo_fii(setor: str | None, subsetor: str | None, segmento: str | None = None) -> str | None:
    texto = _sem_acento(" ".join(filter(None, (subsetor, setor, segmento))))
    if not texto:
        return None
    palavras = set(texto.replace("/", " ").replace("-", " ").split())
    for tipo, chaves in _PALAVRAS_TIPO:
        # Siglas curtas ("cri", "fof") só como palavra inteira, para não casar dentro de outras palavras.
        if any(chave in palavras if len(chave) <= 3 else chave in texto for chave in chaves):
            return tipo
    return None


def tipo_fii(ativo: Ativo, segmento: str | None = None) -> tuple[str | None, bool]:
    """(tipo, inferido). Só para ativos cuja exposição é FII."""
    if classe_alocacao(ativo) != "FII":
        return None, False
    if ativo.tipo_fii in TIPOS_FII:
        return ativo.tipo_fii, False
    inferido = inferir_tipo_fii(ativo.setor, ativo.subsetor, segmento)
    return inferido, inferido is not None


def segmentos_fii(sessao: Session, ativo_ids: set[int]) -> dict[int, str]:
    if not ativo_ids:
        return {}
    consulta = (
        select(Fundamento.ativo_id, Fundamento.segmento_fii)
        .where(Fundamento.ativo_id.in_(ativo_ids), Fundamento.segmento_fii.is_not(None))
        .order_by(Fundamento.data_ref.desc(), Fundamento.fonte)
    )
    resultado: dict[int, str] = {}
    for ativo_id, segmento in sessao.execute(consulta):
        resultado.setdefault(ativo_id, segmento)
    return resultado
