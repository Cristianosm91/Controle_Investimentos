from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from ..dominio import (
    CATEGORIAS_CARTEIRA,
    CATEGORIAS_IR,
    EVENTOS_CAIXA,
    EVENTOS_OPERACAO,
    EVENTOS_PROVENTO,
    GRUPOS_PREJUIZO,
    INDEXADORES,
    MOEDAS,
    TIPOS_FII,
    TIPOS_TESOURO,
)
from ..models import Ativo
from ..schemas import (
    AtualizacaoCotacoesOut,
    MemoriaPrecoMedioOut,
    PassoPrecoMedioOut,
    PosicaoOut,
    ValorInvestidoOut,
)
from ..services import caixa, configuracao, jobs, memoria_pm, painel
from ..services.carteira import LinhaCarteira, carregar_movimentos, montar_carteira
from ..services.exposicao_real import segmentos_fii, tipo_fii
from .deps import InvestidoresDep, SessaoDep, obter_ou_404

router = APIRouter(tags=["carteira"])


@router.get("/posicoes", response_model=list[PosicaoOut])
def listar_posicoes(
    sessao: SessaoDep,
    investidores: InvestidoresDep,
    agrupar: Annotated[str, Query(pattern="^(ativo|investidor)$")] = "ativo",
    somente_abertas: bool = True,
):
    linhas = montar_carteira(sessao, investidores, consolidado=agrupar == "ativo", somente_abertas=somente_abertas)
    investimento = caixa.calcular_valor_investido(sessao, investidores)

    capital_por_chave: dict[int | tuple[int, int], Decimal] = {}
    for (investidor_id, ativo_id), capital in investimento.capital_por_posicao.items():
        chave = ativo_id if agrupar == "ativo" else (investidor_id, ativo_id)
        capital_por_chave[chave] = capital_por_chave.get(chave, Decimal(0)) + capital

    def capital_investido(linha: LinhaCarteira) -> Decimal:
        chave = linha.ativo.id if agrupar == "ativo" else (linha.investidor_id, linha.ativo.id)
        return capital_por_chave.get(chave, Decimal(0))

    classificacao = configuracao.carregar(sessao)
    segmentos = segmentos_fii(sessao, {linha.ativo.id for linha in linhas})
    metricas = painel.metricas_posicoes(
        sessao,
        investidores,
        {
            # Posição encerrada não precisa de cotação: o valor final é zero.
            (l.investidor_id, l.ativo.id): (
                capital_investido(l),
                l.valor_mercado if l.posicao.aberta else Decimal(0),
            )
            for l in linhas
        },
    )
    return [
        PosicaoOut(
            investidor_id=l.investidor_id,
            ativo_id=l.ativo.id,
            ticker=l.ativo.ticker,
            nome=l.ativo.nome,
            classe=l.ativo.classe,
            setor=l.ativo.setor,
            subsetor=l.ativo.subsetor,
            moeda=l.ativo.moeda,
            quantidade=l.posicao.quantidade,
            preco_medio=l.posicao.preco_medio,
            custo=l.posicao.custo,
            valor_investido=capital_investido(l),
            cotacao=l.cotacao.preco if l.cotacao else None,
            cotacao_data=l.cotacao.data if l.cotacao else None,
            cotacao_fonte=l.cotacao.fonte if l.cotacao else None,
            variacao_dia_pct=l.cotacao.variacao_pct if l.cotacao else None,
            valor_mercado=l.valor_mercado,
            lucro_dia=l.lucro_dia,
            lucro_aberto=(
                l.valor_mercado - capital_investido(l)
                if l.posicao.aberta and l.valor_mercado is not None
                else Decimal(0) if not l.posicao.aberta else None
            ),
            lucro_realizado=l.posicao.lucro_realizado,
            lucro_daytrade=l.posicao.lucro_daytrade,
            proventos=l.proventos,
            aluguel=l.aluguel,
            proventos_12m=m.proventos_12m,
            aluguel_12m=m.aluguel_12m,
            yoc_12m=m.yoc_12m,
            tir_aa=m.tir_aa,
            data_inicio=l.posicao.data_inicio,
            book=book.nome if book else None,
            estrategia=book.estrategia.nome if book else None,
            carteira=vinculo.carteira.nome if vinculo else None,
            data_encerramento=None if l.posicao.aberta else l.posicao.data_fim,
            classe_exposicao=l.ativo.classe_exposicao,
            tipo_fii=fii[0],
            tipo_fii_inferido=fii[1],
        )
        for l in linhas
        for m in [metricas[(l.investidor_id, l.ativo.id)]]
        for book in [classificacao.book_principal(l.ativo)]
        for vinculo in [classificacao.carteira(l.ativo.id)]
        for fii in [tipo_fii(l.ativo, segmentos.get(l.ativo.id))]
    ]


@router.get(
    "/posicoes/{ativo_id}/preco-medio",
    response_model=MemoriaPrecoMedioOut,
    description="Como se chegou ao preço médio: cotas, custo e PM depois de cada operação do ativo "
    "(todos os investidores filtrados, ou só `investidor_id`).",
)
def memoria_preco_medio(
    ativo_id: int, sessao: SessaoDep, investidores: InvestidoresDep, investidor_id: int | None = None,
):
    ativo = obter_ou_404(sessao, Ativo, ativo_id)
    if investidor_id is not None:
        if investidores is not None and investidor_id not in investidores:
            raise HTTPException(422, "Investidor fora do filtro selecionado")
        investidores = [investidor_id]
    passos = memoria_pm.calcular(carregar_movimentos(sessao, investidores, ativo_ids={ativo_id}))
    ultimo = passos[-1] if passos else None
    return MemoriaPrecoMedioOut(
        ativo_id=ativo.id,
        ticker=ativo.ticker,
        moeda=ativo.moeda,
        investidores=len({p.investidor_id for p in passos}),
        quantidade=ultimo.quantidade_depois if ultimo else Decimal(0),
        custo=ultimo.custo_depois if ultimo else Decimal(0),
        preco_medio=ultimo.preco_medio_depois if ultimo else None,
        passos=[PassoPrecoMedioOut(**vars(p), preco_medio_depois=p.preco_medio_depois) for p in passos],
    )


@router.get("/carteira/valor-investido", response_model=ValorInvestidoOut)
def valor_investido(sessao: SessaoDep, investidores: InvestidoresDep, classes_excluidas: str | None = Query(None)):
    classes = [classe.strip() for classe in (classes_excluidas or "").split(",") if classe.strip()]
    resultado = caixa.calcular_valor_investido(sessao, investidores, classes)
    return ValorInvestidoOut(
        valor_investido=resultado.valor_investido,
        valor_investido_posicoes_abertas=resultado.valor_investido_posicoes_abertas,
    )


@router.post("/cotacoes/atualizar", response_model=AtualizacaoCotacoesOut)
def atualizar():
    try:
        r = jobs.executar("cotacoes")
    except jobs.TarefaOcupada as erro:
        raise HTTPException(409, str(erro)) from erro
    return AtualizacaoCotacoesOut(atualizados=r.atualizados, sem_cotacao=r.sem_cotacao)


@router.get("/dominio")
def dominio():
    return {
        "eventos_operacao": EVENTOS_OPERACAO,
        "eventos_provento": EVENTOS_PROVENTO,
        "eventos_caixa": EVENTOS_CAIXA,
        "moedas": MOEDAS,
        "indexadores": INDEXADORES,
        "categorias_carteira": CATEGORIAS_CARTEIRA,
        "categorias_ir": CATEGORIAS_IR,
        "grupos_prejuizo": GRUPOS_PREJUIZO,
        "tipos_fii": TIPOS_FII,
        "tipos_tesouro": list(TIPOS_TESOURO),
    }
