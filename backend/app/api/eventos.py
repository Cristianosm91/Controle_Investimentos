from datetime import date
from decimal import Decimal
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query

from ..services import eventos_corporativos
from .deps import InvestidoresDep, SessaoDep

router = APIRouter(prefix="/eventos", tags=["eventos"])


@router.get("/detectar")
def detectar_eventos(
    sessao: SessaoDep,
    ids: InvestidoresDep,
    fonte: Annotated[Literal["cotahist", "yahoo"], Query()] = "cotahist",
    inicio: Annotated[date | None, Query()] = None,
):
    falhas: list[str] = []
    if fonte == "yahoo":
        candidatos, falhas = eventos_corporativos.detectar_splits_yahoo(sessao, ids, inicio)
    else:
        candidatos = eventos_corporativos.detectar_splits_cotahist(sessao, ids, inicio=inicio)

    return {
        "fonte": fonte,
        "falhas": falhas,
        "candidatos": [
            {
                "ativo_id": c.ativo_id,
                "ticker": c.ticker,
                "mercado": c.mercado,
                "data": c.data.isoformat(),
                "tipo": c.tipo,
                "fator": float(c.fator),
                "fonte": c.fonte,
                "detalhe": c.detalhe,
            }
            for c in candidatos
        ],
    }


@router.get("/preview")
def preview_evento(
    sessao: SessaoDep,
    investidor_id: Annotated[int, Query()],
    ativo_id: Annotated[int, Query()],
    tipo: Annotated[Literal["desdobramento", "grupamento"], Query()],
    data: Annotated[date, Query()],
    fator: Annotated[Decimal, Query(gt=0)],
):
    prev = eventos_corporativos.preview_evento(sessao, investidor_id, ativo_id, tipo, data, fator)
    if prev is None:
        raise HTTPException(status_code=404, detail="Ativo não encontrado ou fator inválido.")
    return {
        "ativo_id": prev.ativo_id,
        "ticker": prev.ticker,
        "data": prev.data.isoformat(),
        "tipo": prev.tipo,
        "fator": float(prev.fator),
        "quantidade_antes": float(prev.quantidade_antes),
        "quantidade_depois": float(prev.quantidade_depois),
        "pm_antes": float(prev.pm_antes),
        "pm_depois": float(prev.pm_depois),
    }
