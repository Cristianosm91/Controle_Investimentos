from datetime import date
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import exists, select
from sqlalchemy.exc import IntegrityError

from ..models import Ativo, Operacao, Provento
from ..schemas import AtivoFiltroOut, AtivoIn, AtivoOut, ClasseAtivoIn, CotaOut, SaldoManualIn
from ..services import moeda_ativo, renda_fixa, renda_fixa_fluxos
from ..services.filtros_ativos import ativos_disponiveis, classificar_mercado
from .deps import InvestidoresDep, SessaoDep, obter_ou_404

router = APIRouter(prefix="/ativos", tags=["ativos"])


@router.get("", response_model=list[AtivoOut])
def listar_ativos(
    sessao: SessaoDep,
    busca: Annotated[str | None, Query(max_length=40)] = None,
    personalizados: bool = False,
):
    consulta = select(Ativo).order_by(Ativo.ticker)
    if busca:
        termo = f"%{busca.strip()}%"
        consulta = consulta.where(Ativo.ticker.ilike(termo) | Ativo.nome.ilike(termo))
    if personalizados:
        consulta = consulta.where(~Ativo.cotacao_automatica)
    return sessao.scalars(consulta).all()


@router.get("/disponiveis", response_model=list[AtivoFiltroOut])
def listar_ativos_disponiveis(
    sessao: SessaoDep,
    investidores: InvestidoresDep,
    mercados: Annotated[str | None, Query(max_length=100)] = None,
    classes: Annotated[str | None, Query(max_length=200)] = None,
):
    try:
        ativos = ativos_disponiveis(sessao, investidores, mercados, classes)
    except ValueError as erro:
        raise HTTPException(422, str(erro)) from erro
    return [
        AtivoFiltroOut(
            id=ativo.id,
            ticker=ativo.ticker,
            nome=ativo.nome,
            classe=ativo.classe,
            mercado_tipo=classificar_mercado(ativo),
        )
        for ativo in ativos
    ]


@router.post("", response_model=AtivoOut, status_code=201)
def criar_ativo(dados: AtivoIn, sessao: SessaoDep):
    obj = Ativo(**dados.model_dump(exclude={"confirmar_correcao_moeda"}))
    sessao.add(obj)
    try:
        sessao.commit()
    except IntegrityError:
        sessao.rollback()
        raise HTTPException(409, f"Ativo {dados.ticker} já cadastrado") from None
    sessao.refresh(obj)
    renda_fixa.atualizar(sessao, [obj])
    return obj


@router.put("/{id_}", response_model=AtivoOut)
def alterar_ativo(id_: int, dados: AtivoIn, sessao: SessaoDep):
    obj = obter_ou_404(sessao, Ativo, id_)
    if obj.coingecko_id is not None and (
        dados.classe != "CRIPTO"
        or ("coingecko_id" in dados.model_fields_set and dados.coingecko_id != obj.coingecko_id)
    ):
        raise HTTPException(409, "Não altere a identidade de uma cripto vinculada; cadastre um ativo distinto")
    era_calculado = renda_fixa.calculado(obj)
    if obj.tesouro_tipo and "tesouro_tipo" not in dados.model_fields_set and (dados.indexador or dados.cotacao_automatica):
        raise HTTPException(422, "Título do Tesouro usa o preço oficial: sem cotação automática nem indexador")
    campos = dados.model_dump(exclude={"confirmar_correcao_moeda", "moeda"})
    # Formulários que não editam estes campos não os apagam.
    for campo in ("cnpj", "data_vencimento", "isento_ir", "classe_exposicao", "tipo_fii", "tesouro_tipo", "liquidez_diaria"):
        if campo not in dados.model_fields_set:
            campos.pop(campo)
    if "coingecko_id" not in dados.model_fields_set and dados.classe == "CRIPTO":
        campos.pop("coingecko_id")
    with moeda_ativo.corrigir(sessao, obj, dados.moeda, dados.confirmar_correcao_moeda):
        for campo, valor in campos.items():
            setattr(obj, campo, valor)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(409, f"Ativo {dados.ticker} já cadastrado") from None
    if era_calculado and not renda_fixa.calculado(obj):
        renda_fixa.remover_calculadas(sessao, obj)
    renda_fixa.atualizar(sessao, [obj])
    return obj


@router.patch("/{id_}/classe", response_model=AtivoOut)
def alterar_classe_ativo(id_: int, dados: ClasseAtivoIn, sessao: SessaoDep):
    obj = obter_ou_404(sessao, Ativo, id_)
    if obj.coingecko_id is not None and dados.classe is not None and dados.classe != "CRIPTO":
        raise HTTPException(409, "Não altere a classe de uma cripto vinculada")
    if obj.coingecko_id is not None and "mercado" in dados.model_fields_set and dados.mercado is not None:
        raise HTTPException(409, "Cripto vinculada não possui bolsa de valores")
    with moeda_ativo.corrigir(sessao, obj, dados.moeda or obj.moeda, dados.confirmar_correcao_moeda):
        if dados.classe is not None:
            obj.classe = dados.classe
        if "mercado" in dados.model_fields_set:
            obj.mercado = dados.mercado
        for campo in ("classe_exposicao", "tipo_fii", "setor", "subsetor"):
            if campo in dados.model_fields_set:
                setattr(obj, campo, getattr(dados, campo))
        sessao.commit()
    sessao.refresh(obj)
    return obj


@router.get("/{id_}/cota", response_model=CotaOut)
def cota(id_: int, data: date, sessao: SessaoDep, evento: Annotated[str, Query(pattern="^(C|V)$")] = "V"):
    """Valor da cota de um ativo personalizado na data (preço das aplicações e resgates).

    Título do Tesouro: PU oficial da data (de compra para aplicação, de venda para resgate).
    """
    obj = obter_ou_404(sessao, Ativo, id_)
    if obj.cotacao_automatica:
        raise HTTPException(422, f"{obj.ticker} tem cotação automática")
    try:
        valor = renda_fixa_fluxos.preco_do_dia(sessao, obj, data, evento).valor
    except renda_fixa_fluxos.ErroRendaFixa as erro:
        raise HTTPException(422, str(erro)) from erro
    return CotaOut(ativo_id=obj.id, data=data, cota=valor)


@router.post("/{id_}/saldo", response_model=CotaOut)
def informar_saldo(id_: int, dados: SaldoManualIn, sessao: SessaoDep):
    obj = obter_ou_404(sessao, Ativo, id_)
    if obj.cotacao_automatica:
        raise HTTPException(422, f"{obj.ticker} tem cotação de mercado; não admite saldo manual")
    try:
        valor = renda_fixa.informar_saldo(sessao, obj, dados.data, dados.saldo)
    except ValueError as erro:
        raise HTTPException(422, str(erro)) from erro
    return CotaOut(ativo_id=obj.id, data=dados.data, cota=valor)


@router.delete("/{id_}", status_code=204)
def excluir_ativo(id_: int, sessao: SessaoDep):
    obj = obter_ou_404(sessao, Ativo, id_)
    if any(sessao.scalar(select(exists().where(m.ativo_id == id_))) for m in (Operacao, Provento)):
        raise HTTPException(409, "Ativo possui lançamentos e não pode ser excluído")
    sessao.delete(obj)
    sessao.commit()
