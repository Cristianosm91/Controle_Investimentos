"""Renda fixa simplificada: Tesouro Direto com preço oficial, aplicação em um passo, resgate com prévia editável,
conferência de quantidades, pendências (vencimentos e juros semestrais) e saldos em lote."""

from datetime import date

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from ..dominio import TIPOS_TESOURO
from ..models import Ativo, Corretora, Investidor, Operacao
from ..schemas import (
    AplicacaoIn,
    AplicacaoOut,
    AtivoOut,
    CatalogoTesouroOut,
    ConferenciaIn,
    LoteResgateOut,
    OperacaoOut,
    PendenciaRendaFixaOut,
    PrecoTesouroOut,
    PreviaResgateIn,
    PreviaResgateOut,
    ResgateIn,
    SaldoRendaFixaOut,
    SaldosIn,
    TituloTesouroOut,
)
from ..services import renda_fixa, renda_fixa_fluxos, tesouro
from ..services.renda_fixa_liquida import descrever
from .deps import InvestidoresDep, SessaoDep, obter_ou_404
from .lancamentos import _saida

router = APIRouter(prefix="/renda-fixa", tags=["renda fixa"])


def _validar_refs(sessao, investidor_id: int, corretora_id: int | None) -> None:
    obter_ou_404(sessao, Investidor, investidor_id)
    if corretora_id is not None:
        obter_ou_404(sessao, Corretora, corretora_id)


def _executar(funcao, *args, **kwargs):
    try:
        return funcao(*args, **kwargs)
    except LookupError as erro:
        raise HTTPException(404, str(erro)) from erro
    except renda_fixa_fluxos.ErroRendaFixa as erro:
        raise HTTPException(422, str(erro)) from erro


# ---------- Tesouro Direto ----------

def _catalogo() -> tesouro.Catalogo:
    try:
        return tesouro.catalogo()
    except tesouro.TesouroIndisponivel as erro:
        raise HTTPException(503, f"{erro}. Informe o PU manualmente, se preferir.") from erro


@router.get("/tesouro/titulos", response_model=CatalogoTesouroOut)
def titulos_tesouro(sessao: SessaoDep):
    """Títulos publicados na data mais recente, com o último PU/taxa, e os títulos que já existem como ativo."""
    cat = _catalogo()
    titulos_cadastrados = sessao.scalars(select(Ativo).where(Ativo.tesouro_tipo.is_not(None)))
    ativos = {(a.tesouro_tipo, a.data_vencimento): a.id for a in titulos_cadastrados}
    vistos = set()
    titulos = []
    for tipo, venc, preco in cat.titulos():
        vistos.add((tipo, venc))
        titulos.append(_titulo(tipo, venc, preco, ativos.get((tipo, venc))))
    for (tipo, venc), ativo_id in ativos.items():
        serie = cat.serie(tipo, venc)
        if (tipo, venc) not in vistos and serie is not None:
            titulos.append(_titulo(tipo, venc, serie.ultima, ativo_id))
    return CatalogoTesouroOut(data_base=cat.data_base, atualizado_em=tesouro.atualizado_em(), titulos=titulos)


def _titulo(tipo: str, venc: date, preco: tesouro.Preco, ativo_id: int | None) -> TituloTesouroOut:
    return TituloTesouroOut(
        tipo=tipo, vencimento=venc, data=preco.data, pu_compra=preco.pu_compra, pu_venda=preco.pu_venda,
        taxa_compra=preco.taxa_compra, taxa_venda=preco.taxa_venda, nome=tesouro.nome(tipo, venc),
        codigo=tesouro.codigo(tipo, venc), com_juros=tesouro.com_juros(tipo), ativo_id=ativo_id,
    )


@router.get("/tesouro/preco", response_model=PrecoTesouroOut)
def preco_tesouro(tipo: str, vencimento: date, data: date):
    if tipo not in TIPOS_TESOURO:
        raise HTTPException(422, f"Título do Tesouro deve ser um de {tuple(TIPOS_TESOURO)}")
    preco = _catalogo().preco(tipo, vencimento, data)
    if preco is None:
        raise HTTPException(404, f"Sem preço publicado de {tesouro.nome(tipo, vencimento)} até {data:%d/%m/%Y}")
    return PrecoTesouroOut(
        tipo=tipo, vencimento=vencimento, data=preco.data, pu_compra=preco.pu_compra, pu_venda=preco.pu_venda,
        taxa_compra=preco.taxa_compra, taxa_venda=preco.taxa_venda,
    )


# ---------- Aplicação ----------

@router.post("/aplicacoes", response_model=AplicacaoOut, status_code=201)
def criar_aplicacao(dados: AplicacaoIn, sessao: SessaoDep):
    _validar_refs(sessao, dados.investidor_id, dados.corretora_id)
    ativo, operacao = _executar(renda_fixa_fluxos.criar_aplicacao, sessao, dados)
    return AplicacaoOut(ativo=AtivoOut.model_validate(ativo), operacao=_saida(operacao, OperacaoOut))


# ---------- Resgate ----------

@router.post("/resgates/previa", response_model=PreviaResgateOut)
def previa_resgate(dados: PreviaResgateIn, sessao: SessaoDep):
    obter_ou_404(sessao, Investidor, dados.investidor_id)
    ativo = obter_ou_404(sessao, Ativo, dados.ativo_id)
    p = _executar(
        renda_fixa_fluxos.previa_resgate, sessao, dados.investidor_id, ativo, dados.data,
        quantidade=dados.quantidade, valor_bruto=dados.valor_bruto, preco=dados.preco,
    )
    return PreviaResgateOut(
        ativo_id=ativo.id, ticker=ativo.ticker, data=p.data, preco=p.preco.valor, preco_data=p.preco.data,
        preco_fonte=p.preco.fonte, quantidade=p.quantidade, quantidade_disponivel=p.disponivel, bruto=p.bruto,
        custo=p.custo, rendimento=p.bruto - p.custo, iof=p.iof, ir=p.ir, liquido=p.liquido, isento_ir=ativo.isento_ir,
        lotes=[LoteResgateOut(**vars(lote)) for lote in p.lotes], avisos=p.avisos,
    )


@router.post("/resgates", response_model=OperacaoOut, status_code=201)
def registrar_resgate(dados: ResgateIn, sessao: SessaoDep):
    _validar_refs(sessao, dados.investidor_id, dados.corretora_id)
    return _saida(_executar(renda_fixa_fluxos.registrar_resgate, sessao, dados), OperacaoOut)


# ---------- Conferência de quantidades ----------

@router.post("/conferencia", response_model=list[OperacaoOut])
def conferir(dados: ConferenciaIn, sessao: SessaoDep):
    operacoes: list[Operacao] = _executar(renda_fixa_fluxos.conferir, sessao, dados.ajustes)
    return [_saida(o, OperacaoOut) for o in operacoes]


# ---------- Pendências ----------

@router.get("/pendencias", response_model=list[PendenciaRendaFixaOut])
def pendencias(sessao: SessaoDep, investidores: InvestidoresDep):
    return [
        PendenciaRendaFixaOut(
            tipo=p.tipo, investidor_id=p.investidor_id, ativo_id=p.ativo.id, ticker=p.ativo.ticker, nome=p.ativo.nome,
            data=p.data, quantidade=p.quantidade, preco_sugerido=p.preco_sugerido, valor_sugerido=p.valor_sugerido,
            ir_sugerido=p.ir_sugerido, descricao=p.descricao, corretora_id=p.corretora_id,
        )
        for p in renda_fixa_fluxos.pendencias(sessao, investidores)
    ]


# ---------- Saldos em lote ----------

@router.get("/saldos", response_model=list[SaldoRendaFixaOut])
def listar_saldos(sessao: SessaoDep):
    return [
        SaldoRendaFixaOut(
            ativo_id=s.ativo.id, ticker=s.ativo.ticker, nome=s.ativo.nome, descricao=descrever(s.ativo),
            calculado=renda_fixa.calculado(s.ativo), quantidade=s.quantidade, cota=s.cota, saldo=s.saldo,
            ultima_atualizacao=s.ultima_atualizacao,
        )
        for s in renda_fixa_fluxos.saldos(sessao)
    ]


@router.post("/saldos", response_model=list[SaldoRendaFixaOut])
def informar_saldos(dados: SaldosIn, sessao: SessaoDep):
    if len({i.ativo_id for i in dados.itens}) != len(dados.itens):
        raise HTTPException(422, "Cada ativo deve aparecer uma vez")
    _executar(renda_fixa_fluxos.informar_saldos, sessao, dados.data, [(i.ativo_id, i.saldo) for i in dados.itens])
    return listar_saldos(sessao)
