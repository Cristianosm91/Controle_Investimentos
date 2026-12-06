"""Renda fixa simplificada: aplicação em um passo, resgate com prévia editável, conferência de quantidades,
pendências (vencimentos e juros semestrais) e atualização de saldos em lote.

Os lançamentos continuam sendo operações comuns (compra = aplicação, venda = resgate), então carteira, caixa,
rentabilidade e IR seguem as mesmas regras. Os valores sugeridos aqui são sempre conferidos pelo usuário antes
de gravar.
"""

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import date, timedelta
from decimal import ROUND_DOWN, ROUND_HALF_UP, Decimal

from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..models import Ativo, Cotacao, Operacao, Provento
from ..schemas import AjusteOperacaoIn, AplicacaoIn, AtivoIn, NovoTituloIn, ResgateIn
from . import auditoria, renda_fixa, tesouro
from .carteira import cambios_atuais, carregar_posicoes
from .cdi import CdiIndisponivel
from .renda_fixa_liquida import Aplicacao, aliquota_iof, aliquota_ir, aplicacoes_abertas, aplicacoes_da_posicao

ZERO = Decimal(0)
_CENTAVO = Decimal("0.01")
_RESIDUO = Decimal("1e-8")
FRACAO_TESOURO = Decimal("0.01")
_JANELA_CUPOM = timedelta(days=7)
FONTE_PRECO_APLICACAO = "PU da aplicação"


class ErroRendaFixa(ValueError):
    pass


def _centavos(valor: Decimal) -> Decimal:
    return valor.quantize(_CENTAVO, ROUND_HALF_UP)


def validar_ativo(ativo: Ativo) -> Ativo:
    if ativo.cotacao_automatica or ativo.classe == "CRIPTO":
        raise ErroRendaFixa(f"{ativo.ticker} não é um ativo de renda fixa/personalizado")
    return ativo


# ---------- Preço do dia ----------

@dataclass
class PrecoDia:
    valor: Decimal
    data: date | None
    fonte: str
    taxa: Decimal | None = None


def preco_do_dia(sessao: Session, ativo: Ativo, dia: date, evento: str = "V") -> PrecoDia:
    """Tesouro: PU oficial (compra na aplicação, venda no resgate); demais: cota calculada ou último saldo."""
    if ativo.tesouro_tipo:
        try:
            preco = tesouro.preco_do_ativo(ativo, dia, tesouro.catalogo())
        except tesouro.TesouroIndisponivel:
            preco = None
        if preco is not None:
            compra = evento == "C" and preco.pu_compra is not None
            pu = preco.pu_compra if compra else (preco.pu_venda or preco.pu_compra)
            if pu:
                return PrecoDia(
                    pu, preco.data, f"{tesouro.FONTE} · PU de {'compra' if compra else 'venda'}",
                    preco.taxa_compra if compra else preco.taxa_venda,
                )
    try:
        valor = renda_fixa.valor_cota(sessao, ativo, dia)
    except CdiIndisponivel as erro:
        raise ErroRendaFixa(str(erro)) from erro
    if ativo.tesouro_tipo:
        fonte = "Último PU gravado"
    elif renda_fixa.calculado(ativo):
        fonte = "Cota calculada pelo indexador"
    else:
        fonte = "Última cota pelo saldo informado"
    return PrecoDia(valor, dia, fonte)


# ---------- Aplicação ----------

def _sugerir_ticker(sessao: Session, novo: NovoTituloIn, dia: date) -> str:
    """Ex.: CDB-BANCOX-0627 (tipo, emissor e mês/ano do vencimento), cabendo um sufixo -N em 20 caracteres."""
    tipo = "".join(c for c in novo.tipo.upper() if c.isalnum())[:6]
    sufixo = f"{novo.data_vencimento or dia:%m%y}"
    emissor = "".join(c for c in (novo.emissor or "").upper() if c.isalnum())[: 16 - len(tipo) - len(sufixo) - 2]
    base = "-".join(p for p in (tipo, emissor, sufixo) if p)
    usados = set(sessao.scalars(select(Ativo.ticker).where(Ativo.ticker.like(f"{base}%"))))
    return next(c for c in (base, *(f"{base}-{n}" for n in range(2, 1000))) if c not in usados)


def _novo_ativo(sessao: Session, novo: NovoTituloIn, dia: date) -> Ativo:
    ticker = novo.ticker or _sugerir_ticker(sessao, novo, dia)
    if sessao.scalar(select(Ativo.id).where(Ativo.ticker == ticker.upper())) is not None:
        raise ErroRendaFixa(f"Código {ticker.upper()} já cadastrado: escolha outro ou aplique no título existente")
    nome = novo.nome or " ".join(p for p in (novo.tipo, novo.emissor) if p)
    try:
        dados = AtivoIn(
            ticker=ticker, nome=nome, classe="R.FIXA", moeda="BRL", mercado=None, cotacao_automatica=False,
            indexador=novo.indexador, indexador_pct=novo.indexador_pct, taxa_aa=novo.taxa_aa,
            data_base=dia if novo.indexador else None, cnpj=novo.cnpj, data_vencimento=novo.data_vencimento,
            isento_ir=novo.isento_ir, liquidez_diaria=novo.liquidez_diaria,
        )
    except ValidationError as erro:
        raise ErroRendaFixa(erro.errors()[0]["msg"].removeprefix("Value error, ")) from erro
    ativo = Ativo(**dados.model_dump(exclude={"confirmar_correcao_moeda"}))
    sessao.add(ativo)
    sessao.flush()
    return ativo


def criar_aplicacao(sessao: Session, dados: AplicacaoIn) -> tuple[Ativo, Operacao]:
    if dados.tesouro is not None:
        ativo = tesouro.ativo_do_titulo(sessao, dados.tesouro.tipo, dados.tesouro.vencimento)
    elif dados.novo is not None:
        ativo = _novo_ativo(sessao, dados.novo, dados.data)
    else:
        ativo = sessao.get(Ativo, dados.ativo_id)
        if ativo is None:
            raise LookupError("Ativo não encontrado")
        validar_ativo(ativo)
    if ativo.moeda != "BRL":
        raise ErroRendaFixa(f"{ativo.ticker} está em {ativo.moeda}: lance em Operações informando o câmbio")
    if ativo.data_vencimento and dados.data >= ativo.data_vencimento:
        raise ErroRendaFixa(f"{ativo.ticker} vence em {ativo.data_vencimento:%d/%m/%Y}: a aplicação deve ser antes")
    if renda_fixa.calculado(ativo) and dados.data < ativo.data_base:
        raise ErroRendaFixa(
            f"{ativo.ticker} rende desde {ativo.data_base:%d/%m/%Y}: aplicações antes dessa data não são aceitas"
        )
    operacao = Operacao(
        investidor_id=dados.investidor_id, ativo_id=ativo.id, corretora_id=dados.corretora_id, data=dados.data,
        evento="C", quantidade=dados.quantidade, preco=dados.preco, taxas=dados.taxas, irrf=ZERO, moeda="BRL",
        cambio=Decimal(1), observacao=dados.observacao, origem="manual",
    )
    sessao.add(operacao)
    sessao.flush()
    auditoria.registrar(sessao, operacao, "criado")
    sessao.commit()
    if renda_fixa.calculado(ativo):
        renda_fixa.atualizar(sessao, [ativo])
    elif ativo.tesouro_tipo:
        try:
            tesouro.gravar_cotacoes(sessao, [ativo])
        except tesouro.TesouroIndisponivel:
            pass  # a cotação oficial entra na próxima atualização do Tesouro
        if sessao.scalar(select(Cotacao.id).where(Cotacao.ativo_id == ativo.id).limit(1)) is None:
            # Título fora do catálogo ou fonte indisponível: o PU conferido na aplicação avalia a posição até lá.
            renda_fixa.gravar_precos(sessao, ativo.id, [(dados.data, dados.preco)], FONTE_PRECO_APLICACAO)
            sessao.commit()
    sessao.refresh(operacao)
    return ativo, operacao


# ---------- Resgate ----------

def _aplicacoes(sessao: Session, investidor_id: int, ativo: Ativo, dia: date) -> tuple[list[Aplicacao], Decimal]:
    posicao = carregar_posicoes(sessao, [investidor_id], ate=dia, ativo_ids={ativo.id}).get((investidor_id, ativo.id))
    if posicao is None or not posicao.aberta:
        return [], ZERO
    movimentos = sessao.execute(
        select(Operacao.data, Operacao.evento, Operacao.quantidade, Operacao.preco, Operacao.taxas, Operacao.cambio)
        .where(Operacao.investidor_id == investidor_id, Operacao.ativo_id == ativo.id, Operacao.data <= dia,
               ~Operacao.daytrade)
        .order_by(Operacao.data, Operacao.id)
    ).all()
    aplicacoes = aplicacoes_da_posicao(
        [tuple(m) for m in movimentos], posicao.quantidade, posicao.custo, posicao.data_inicio or dia,
    )
    return aplicacoes, posicao.quantidade


@dataclass
class LoteResgate:
    data: date
    quantidade: Decimal
    custo: Decimal
    bruto: Decimal
    dias: int
    aliquota_iof: Decimal
    aliquota_ir: Decimal
    iof: Decimal
    ir: Decimal


@dataclass
class PreviaResgate:
    ativo: Ativo
    data: date
    preco: PrecoDia
    quantidade: Decimal
    disponivel: Decimal
    bruto: Decimal = ZERO
    custo: Decimal = ZERO
    iof: Decimal = ZERO
    ir: Decimal = ZERO
    lotes: list[LoteResgate] = field(default_factory=list)
    avisos: list[str] = field(default_factory=list)

    @property
    def liquido(self) -> Decimal:
        return self.bruto - self.iof - self.ir


def previa_resgate(
    sessao: Session, investidor_id: int, ativo: Ativo, dia: date, quantidade: Decimal | None = None,
    valor_bruto: Decimal | None = None, preco: Decimal | None = None,
) -> PreviaResgate:
    validar_ativo(ativo)
    aplicacoes, disponivel = _aplicacoes(sessao, investidor_id, ativo, dia)
    if disponivel <= 0:
        raise ErroRendaFixa(f"Sem posição de {ativo.ticker} em {dia:%d/%m/%Y}")
    preco_dia = preco_do_dia(sessao, ativo, dia) if preco is None else PrecoDia(preco, dia, "Informado por você")
    if preco_dia.valor <= 0:
        raise ErroRendaFixa("Preço unitário deve ser maior que zero")
    avisos = []
    if quantidade is None:
        if valor_bruto is None:
            quantidade = disponivel
        else:
            quantidade = valor_bruto / preco_dia.valor
            if quantidade >= disponivel:
                quantidade = disponivel
                avisos.append("Valor igual ou maior que o saldo: considerado resgate total")
            else:
                quantidade = quantidade.quantize(FRACAO_TESOURO if ativo.tesouro_tipo else _RESIDUO, ROUND_DOWN)
    if quantidade <= 0:
        raise ErroRendaFixa("Quantidade a resgatar deve ser maior que zero")
    if quantidade > disponivel + _RESIDUO:
        raise ErroRendaFixa(f"Quantidade maior que a posição em {dia:%d/%m/%Y} ({disponivel.normalize():f})")

    cambio = cambios_atuais(sessao).get(ativo.moeda, Decimal(1))
    previa = PreviaResgate(ativo, dia, preco_dia, quantidade, disponivel, avisos=avisos)
    resto = quantidade
    for aplicacao in aplicacoes:
        if resto <= _RESIDUO:
            break
        usada = min(resto, aplicacao.quantidade)
        resto -= usada
        custo = aplicacao.custo * usada / aplicacao.quantidade
        bruto = usada * preco_dia.valor * cambio
        dias = (dia - aplicacao.data).days
        rendimento = bruto - custo
        aliq_iof, aliq_ir = aliquota_iof(dias), (ZERO if ativo.isento_ir else aliquota_ir(dias))
        iof = rendimento * aliq_iof if rendimento > 0 else ZERO
        ir = (rendimento - iof) * aliq_ir if rendimento > 0 else ZERO
        previa.lotes.append(LoteResgate(aplicacao.data, usada, custo, bruto, dias, aliq_iof, aliq_ir, iof, ir))
        previa.bruto += bruto
        previa.custo += custo
        previa.iof += iof
        previa.ir += ir
    previa.bruto, previa.custo = _centavos(previa.bruto), _centavos(previa.custo)
    previa.iof, previa.ir = _centavos(previa.iof), _centavos(previa.ir)

    if ativo.tesouro_tipo and preco_dia.data and preco_dia.data != dia and preco is None:
        avisos.append(f"PU de {preco_dia.data:%d/%m/%Y}: último publicado até a data do resgate")
    if ativo.liquidez_diaria is False and ativo.data_vencimento and dia < ativo.data_vencimento:
        avisos.append("Título sem liquidez diária: confirme se a instituição permite o resgate antecipado")
    if not ativo.tesouro_tipo and not renda_fixa.calculado(ativo) and preco is None:
        avisos.append("Preço pela última cota/saldo informado: atualize o saldo antes se ele estiver defasado")
    if ativo.isento_ir:
        avisos.append("Isento de IR: só o IOF (resgates em até 29 dias) é calculado")
    return previa


def registrar_resgate(sessao: Session, dados: ResgateIn) -> Operacao:
    ativo = sessao.get(Ativo, dados.ativo_id)
    if ativo is None:
        raise LookupError("Ativo não encontrado")
    validar_ativo(ativo)
    if ativo.moeda != "BRL":
        raise ErroRendaFixa(f"{ativo.ticker} está em {ativo.moeda}: lance o resgate em Operações informando o câmbio")
    _, disponivel = _aplicacoes(sessao, dados.investidor_id, ativo, dados.data)
    if dados.quantidade > disponivel + _RESIDUO:
        raise ErroRendaFixa(f"Quantidade maior que a posição em {dados.data:%d/%m/%Y} ({disponivel.normalize():f})")
    final = carregar_posicoes(sessao, [dados.investidor_id], ativo_ids={ativo.id}).get((dados.investidor_id, ativo.id))
    if final is None or dados.quantidade > final.quantidade + _RESIDUO:
        raise ErroRendaFixa("Resgates posteriores já consomem essa quantidade: confira os lançamentos do título")
    partes = [dados.observacao or "Resgate"]
    if dados.iof:
        partes.append(f"IOF R$ {dados.iof:.2f} incluído nas taxas")
    operacao = Operacao(
        investidor_id=dados.investidor_id, ativo_id=ativo.id, corretora_id=dados.corretora_id, data=dados.data,
        evento="V", quantidade=-dados.quantidade, preco=dados.preco, taxas=dados.iof + dados.taxas, irrf=dados.ir,
        moeda="BRL", cambio=Decimal(1), observacao=" · ".join(partes)[:200], origem="manual",
    )
    sessao.add(operacao)
    sessao.flush()
    auditoria.registrar(sessao, operacao, "criado")
    sessao.commit()
    sessao.refresh(operacao)
    return operacao


# ---------- Conferência de quantidades ----------

def conferir(sessao: Session, ajustes: Sequence[AjusteOperacaoIn]) -> list[Operacao]:
    """Corrige quantidade/preço de aplicações e resgates (ex.: frações do Tesouro diferentes do extrato)."""
    operacoes = {o.id: o for o in sessao.scalars(select(Operacao).where(Operacao.id.in_([a.operacao_id for a in ajustes])))}
    anteriores = {}
    for ajuste in ajustes:
        operacao = operacoes.get(ajuste.operacao_id)
        if operacao is None:
            raise LookupError(f"Lançamento {ajuste.operacao_id} não encontrado")
        validar_ativo(operacao.ativo)
        if operacao.evento not in ("C", "V"):
            raise ErroRendaFixa("Só aplicações e resgates podem ser ajustados na conferência")
        anteriores[operacao.id] = auditoria.snapshot(operacao)
        operacao.quantidade = ajuste.quantidade if operacao.evento == "C" else -ajuste.quantidade
        operacao.preco = ajuste.preco
    sessao.flush()
    for investidor_id, ativo_id in {(o.investidor_id, o.ativo_id) for o in operacoes.values()}:
        saldo = ZERO
        for dia, quantidade, ticker in sessao.execute(
            select(Operacao.data, Operacao.quantidade, Ativo.ticker).join(Ativo, Ativo.id == Operacao.ativo_id)
            .where(Operacao.investidor_id == investidor_id, Operacao.ativo_id == ativo_id)
            .order_by(Operacao.data, Operacao.id)
        ):
            saldo += quantidade
            if saldo < -_RESIDUO:
                sessao.rollback()
                raise ErroRendaFixa(f"Com esses valores a posição de {ticker} ficaria negativa em {dia:%d/%m/%Y}")
    for operacao in operacoes.values():
        auditoria.registrar(sessao, operacao, "alterado", anteriores[operacao.id])
    sessao.commit()
    return list(operacoes.values())


# ---------- Pendências: vencimentos e juros semestrais ----------

@dataclass
class Pendencia:
    tipo: str  # VENCIMENTO | CUPOM
    investidor_id: int
    ativo: Ativo
    data: date
    quantidade: Decimal
    preco_sugerido: Decimal | None
    valor_sugerido: Decimal | None
    ir_sugerido: Decimal | None
    descricao: str
    corretora_id: int | None = None


def _catalogo_opcional() -> tesouro.Catalogo | None:
    try:
        return tesouro.catalogo(baixar_se_ausente=False)
    except tesouro.TesouroIndisponivel:
        return None


def pendencias(sessao: Session, investidor_ids: Sequence[int] | None, hoje: date | None = None) -> list[Pendencia]:
    hoje = hoje or date.today()
    itens: list[Pendencia] = []
    cat = None

    vencidos = {a.id: a for a in sessao.scalars(select(Ativo).where(
        ~Ativo.cotacao_automatica, Ativo.classe != "CRIPTO", Ativo.data_vencimento <= hoje,
    ))}
    if vencidos:
        if any(a.tesouro_tipo for a in vencidos.values()):
            cat = _catalogo_opcional()
        for (investidor_id, ativo_id), posicao in carregar_posicoes(sessao, investidor_ids, ativo_ids=set(vencidos)).items():
            if not posicao.aberta:
                continue
            ativo = vencidos[ativo_id]
            if ativo.tesouro_tipo:
                preco = tesouro.valor_no_vencimento(ativo, cat)
            else:
                try:
                    preco = renda_fixa.valor_cota(sessao, ativo, ativo.data_vencimento)
                except CdiIndisponivel:
                    preco = None
            itens.append(Pendencia(
                "VENCIMENTO", investidor_id, ativo, ativo.data_vencimento, posicao.quantidade, preco,
                _centavos(posicao.quantidade * preco) if preco else None, None,
                f"{ativo.ticker} venceu em {ativo.data_vencimento:%d/%m/%Y}: confira e confirme o resgate",
            ))

    com_juros = {a.id: a for a in sessao.scalars(select(Ativo).where(Ativo.tesouro_tipo.like("%Juros Semestrais")))}
    if com_juros:
        consulta = (
            select(Operacao.investidor_id, Operacao.ativo_id, Operacao.data, Operacao.evento, Operacao.quantidade,
                   Operacao.preco, Operacao.taxas, Operacao.cambio, Operacao.corretora_id)
            .where(Operacao.ativo_id.in_(list(com_juros)), ~Operacao.daytrade)
            .order_by(Operacao.data, Operacao.id)
        )
        if investidor_ids:
            consulta = consulta.where(Operacao.investidor_id.in_(investidor_ids))
        movimentos: dict[tuple[int, int], list[tuple]] = defaultdict(list)
        corretoras_op: dict[tuple[int, int], list[tuple[date, int | None]]] = defaultdict(list)
        for investidor_id, ativo_id, dia_op, evento, quantidade, preco, taxas, cambio, corretora_id in sessao.execute(consulta):
            movimentos[(investidor_id, ativo_id)].append((dia_op, evento, quantidade, preco, taxas, cambio))
            corretoras_op[(investidor_id, ativo_id)].append((dia_op, corretora_id))
        pagos: dict[tuple[int, int], list[date]] = defaultdict(list)
        for investidor_id, ativo_id, dia in sessao.execute(
            select(Provento.investidor_id, Provento.ativo_id, Provento.data_pagamento)
            .where(Provento.ativo_id.in_(list(com_juros)), Provento.evento.in_(("JUROS_RF", "RENDIMENTO")))
        ):
            pagos[(investidor_id, ativo_id)].append(dia)
        for (investidor_id, ativo_id), movs in movimentos.items():
            ativo = com_juros[ativo_id]
            for dia in tesouro.datas_cupom(ativo.data_vencimento, movs[0][0], min(hoje, ativo.data_vencimento)):
                anteriores = [m for m in movs if m[0] < dia]
                quantidade = sum((m[2] for m in anteriores), ZERO)
                if quantidade <= _RESIDUO or any(abs(p - dia) <= _JANELA_CUPOM for p in pagos[(investidor_id, ativo_id)]):
                    continue
                por_titulo = tesouro.cupom_estimado(ativo.tesouro_tipo, dia)
                valor = _centavos(quantidade * por_titulo) if por_titulo else None
                ir = None
                if valor is not None:
                    abertas = aplicacoes_abertas(anteriores)
                    total = sum((a.quantidade for a in abertas), ZERO)
                    if total > 0:
                        ir = _centavos(sum(
                            (valor * a.quantidade / total * aliquota_ir((dia - a.data).days) for a in abertas), ZERO
                        ))
                corretoras = {c for d, c in corretoras_op[(investidor_id, ativo_id)] if d < dia and c is not None}
                corretora_id = next(iter(corretoras)) if len(corretoras) == 1 else None
                itens.append(Pendencia(
                    "CUPOM", investidor_id, ativo, dia, quantidade, por_titulo, valor, ir,
                    f"Juros semestrais de {ativo.ticker} em {dia:%d/%m/%Y}: confira o valor no extrato e registre",
                    corretora_id=corretora_id,
                ))
    return sorted(itens, key=lambda p: (p.data, p.ativo.ticker, p.investidor_id, p.tipo))


# ---------- Saldos em lote (ativos sem preço oficial) ----------

@dataclass
class SaldoAtivo:
    ativo: Ativo
    quantidade: Decimal
    cota: Decimal | None
    ultima_atualizacao: date | None

    @property
    def saldo(self) -> Decimal | None:
        return _centavos(self.quantidade * self.cota) if self.cota is not None else None


def saldos(sessao: Session, hoje: date | None = None) -> list[SaldoAtivo]:
    hoje = hoje or date.today()
    ativos = {a.id: a for a in sessao.scalars(select(Ativo).where(
        ~Ativo.cotacao_automatica, Ativo.classe != "CRIPTO", Ativo.tesouro_tipo.is_(None),
    ))}
    if not ativos:
        return []
    quantidades: dict[int, Decimal] = defaultdict(lambda: ZERO)
    for (_, ativo_id), posicao in carregar_posicoes(sessao, None, ativo_ids=set(ativos)).items():
        if posicao.aberta:
            quantidades[ativo_id] += posicao.quantidade
    manuais = dict(sessao.execute(
        select(Cotacao.ativo_id, func.max(Cotacao.data))
        .where(Cotacao.ativo_id.in_(list(quantidades)), Cotacao.fonte == renda_fixa.FONTE_MANUAL)
        .group_by(Cotacao.ativo_id)
    ).all()) if quantidades else {}
    resultado = []
    for ativo_id, quantidade in quantidades.items():
        ativo = ativos[ativo_id]
        try:
            cota = renda_fixa.valor_cota(sessao, ativo, hoje)
        except CdiIndisponivel:
            cota = None
        resultado.append(SaldoAtivo(ativo, quantidade, cota, manuais.get(ativo_id)))
    return sorted(resultado, key=lambda s: s.ativo.ticker)


def informar_saldos(sessao: Session, dia: date, itens: Sequence[tuple[int, Decimal]]) -> list[tuple[Ativo, Decimal]]:
    """Valida todos os saldos antes de gravar: ou entram todos, ou nenhum."""
    ativos = {a.id: a for a in sessao.scalars(select(Ativo).where(Ativo.id.in_([i for i, _ in itens])))}
    cotas = []
    for ativo_id, saldo in itens:
        ativo = ativos.get(ativo_id)
        if ativo is None:
            raise LookupError(f"Ativo {ativo_id} não encontrado")
        validar_ativo(ativo)
        try:
            cotas.append((ativo, saldo / renda_fixa.quantidade_para_saldo(sessao, ativo, dia)))
        except ValueError as erro:
            raise ErroRendaFixa(f"{ativo.ticker}: {erro}") from erro
    for ativo, cota in cotas:
        renda_fixa.gravar_precos(sessao, ativo.id, [(dia, cota)], renda_fixa.FONTE_MANUAL)
    sessao.commit()
    calculados = [a for a, _ in cotas if renda_fixa.calculado(a)]
    if calculados:
        renda_fixa.atualizar(sessao, calculados)
    return cotas
