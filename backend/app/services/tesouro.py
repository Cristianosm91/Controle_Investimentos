"""Tesouro Direto: preços e taxas oficiais publicados no Tesouro Transparente.

O arquivo público traz todo o histórico (≈15 MB, atualizado a cada dia útil). Fica em cache no disco, ao lado do
banco, e só é baixado de novo quando o servidor indica mudança (If-Modified-Since). Em memória cada título vira
séries compactas (array), consultadas para sugerir o PU de aplicações e resgates e para gravar a cotação diária
(PU de venda = marcação a mercado) dos títulos em carteira.
"""

import bisect
import logging
import math
import os
import threading
import time
from array import array
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal
from email.utils import formatdate, parsedate_to_datetime
from pathlib import Path

import httpx
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..config import settings
from ..dominio import TIPOS_TESOURO
from ..models import Ativo, Cotacao, Operacao
from .renda_fixa import gravar_precos

log = logging.getLogger(__name__)

URL = (
    "https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/"
    "796d2059-14e9-44e3-80c9-2d9e30b405c1/download/PrecoTaxaTesouroDireto.csv"
)
FONTE = "Tesouro Transparente"
_CABECALHO = b"Tipo Titulo;"
# Cupom semestral do Tesouro Prefixado com Juros Semestrais: 10% a.a. sobre R$ 1.000 → 1000 x (1,1^0,5 - 1).
CUPOM_PREFIXADO_JUROS = Decimal("48.808848")
VALOR_FACE_PREFIXADO = Decimal(1000)


class TesouroIndisponivel(Exception):
    pass


def caminho_cache() -> Path:
    return settings.db_path.parent / "cache" / "tesouro_precos.csv"


def com_juros(tipo: str | None) -> bool:
    return bool(tipo) and "Juros Semestrais" in tipo


def codigo(tipo: str, vencimento: date) -> str:
    return f"TD-{TIPOS_TESOURO[tipo]}-{vencimento.year}"


def nome(tipo: str, vencimento: date) -> str:
    return f"{tipo} {vencimento.year}"


# ---------- Catálogo (arquivo do Tesouro Transparente) ----------

@dataclass(frozen=True)
class Preco:
    data: date
    pu_compra: Decimal | None
    pu_venda: Decimal | None
    taxa_compra: Decimal | None  # fração a.a. (0,075 = 7,5%)
    taxa_venda: Decimal | None


def _valor(x: float, escala: int = 1) -> Decimal | None:
    return None if math.isnan(x) else Decimal(f"{x:.2f}") / escala


@dataclass
class Serie:
    datas: array = field(default_factory=lambda: array("l"))
    pu_compra: array = field(default_factory=lambda: array("d"))
    pu_venda: array = field(default_factory=lambda: array("d"))
    taxa_compra: array = field(default_factory=lambda: array("d"))
    taxa_venda: array = field(default_factory=lambda: array("d"))

    def _preco(self, i: int) -> Preco:
        return Preco(
            date.fromordinal(self.datas[i]), _valor(self.pu_compra[i]), _valor(self.pu_venda[i]),
            _valor(self.taxa_compra[i], 100), _valor(self.taxa_venda[i], 100),
        )

    def preco(self, dia: date) -> Preco | None:
        """Último preço publicado até a data (o próprio dia ou o dia útil anterior)."""
        i = bisect.bisect_right(self.datas, dia.toordinal()) - 1
        return self._preco(i) if i >= 0 else None

    def pus_venda(self, desde: date) -> list[tuple[date, Decimal]]:
        inicio = bisect.bisect_left(self.datas, desde.toordinal())
        return [
            (date.fromordinal(self.datas[i]), Decimal(f"{self.pu_venda[i]:.2f}"))
            for i in range(inicio, len(self.datas))
            if not math.isnan(self.pu_venda[i])
        ]

    @property
    def ultima(self) -> Preco:
        return self._preco(len(self.datas) - 1)


@dataclass
class Catalogo:
    series: dict[tuple[str, date], Serie]
    data_base: date

    def serie(self, tipo: str, vencimento: date) -> Serie | None:
        return self.series.get((tipo, vencimento))

    def preco(self, tipo: str, vencimento: date, dia: date) -> Preco | None:
        serie = self.serie(tipo, vencimento)
        return serie.preco(dia) if serie else None

    def vencimentos(self, tipo: str, ano: int) -> list[date]:
        return sorted(v for t, v in self.series if t == tipo and v.year == ano)

    def titulos(self) -> list[tuple[str, date, Preco]]:
        """Títulos ainda publicados (presentes na data mais recente do arquivo), por tipo e vencimento."""
        atual = self.data_base.toordinal()
        return sorted(
            ((t, v, s.ultima) for (t, v), s in self.series.items() if s.datas[-1] == atual),
            key=lambda x: (x[0], x[1]),
        )


def _numero(texto: str) -> float:
    texto = texto.strip()
    return float(texto.replace(".", "").replace(",", ".")) if texto else math.nan


def interpretar(conteudo: bytes) -> Catalogo:
    if conteudo.startswith(b"\xef\xbb\xbf"):
        conteudo = conteudo[3:]
    if not conteudo.startswith(_CABECALHO):
        raise TesouroIndisponivel("Arquivo de preços do Tesouro em formato inesperado")
    linhas = conteudo.decode("latin-1").splitlines()
    cabecalho = [c.strip().lower() for c in linhas[0].split(";")]
    try:
        indice = {nome_coluna: cabecalho.index(nome_coluna) for nome_coluna in (
            "tipo titulo", "data vencimento", "data base", "taxa compra manha", "taxa venda manha",
            "pu compra manha", "pu venda manha",
        )}
    except ValueError as erro:
        raise TesouroIndisponivel(f"Arquivo de preços do Tesouro sem a coluna esperada: {erro}") from erro
    datas: dict[str, int] = {}

    def ordinal(texto: str) -> int:
        if texto not in datas:
            datas[texto] = date(int(texto[6:10]), int(texto[3:5]), int(texto[0:2])).toordinal()
        return datas[texto]

    brutas: dict[tuple[str, int], list[tuple[int, float, float, float, float]]] = {}
    for linha in linhas[1:]:
        partes = linha.split(";")
        if len(partes) < len(cabecalho):
            continue
        tipo = partes[indice["tipo titulo"]].strip()
        if tipo not in TIPOS_TESOURO:
            continue
        try:
            chave = (tipo, ordinal(partes[indice["data vencimento"]].strip()))
            brutas.setdefault(chave, []).append((
                ordinal(partes[indice["data base"]].strip()),
                _numero(partes[indice["pu compra manha"]]), _numero(partes[indice["pu venda manha"]]),
                _numero(partes[indice["taxa compra manha"]]), _numero(partes[indice["taxa venda manha"]]),
            ))
        except ValueError:
            continue
    if not brutas:
        raise TesouroIndisponivel("Arquivo de preços do Tesouro sem títulos reconhecidos")
    series: dict[tuple[str, date], Serie] = {}
    for (tipo, venc), registros in brutas.items():
        serie = Serie()
        for dia, pu_c, pu_v, tx_c, tx_v in sorted(dict((r[0], r) for r in registros).values()):
            serie.datas.append(dia)
            serie.pu_compra.append(pu_c)
            serie.pu_venda.append(pu_v)
            serie.taxa_compra.append(tx_c)
            serie.taxa_venda.append(tx_v)
        series[(tipo, date.fromordinal(venc))] = serie
    return Catalogo(series, date.fromordinal(max(s.datas[-1] for s in series.values())))


_trava_download = threading.Lock()
_trava_catalogo = threading.Lock()
_cache: tuple[tuple[int, int], Catalogo] | None = None
# Após falha no download sob demanda, telas e importações não tentam de novo por alguns minutos (a tarefa agendada,
# que chama `baixar` diretamente, segue tentando).
_ESPERA_APOS_FALHA_S = 10 * 60
_falha_download: tuple[float, str] | None = None


def limpar_cache() -> None:
    global _cache, _falha_download
    with _trava_catalogo:
        _cache = None
        _falha_download = None


def baixar(cliente: httpx.Client | None = None) -> bool:
    """Baixa o arquivo se mudou desde o cache. True = arquivo novo gravado; False = cache já atualizado."""
    caminho = caminho_cache()
    with _trava_download:
        cabecalhos = {"User-Agent": "InvestHub/1.0"}
        if caminho.is_file():
            cabecalhos["If-Modified-Since"] = formatdate(caminho.stat().st_mtime, usegmt=True)
        resposta = None
        for tentativa in range(3):
            try:
                resposta = (cliente or httpx).get(URL, headers=cabecalhos, timeout=120, follow_redirects=True)
                if resposta.status_code == 429 or resposta.status_code >= 500:
                    raise httpx.HTTPStatusError("Fonte indisponível", request=resposta.request, response=resposta)
                break
            except (httpx.TransportError, httpx.HTTPStatusError) as erro:
                if tentativa < 2:
                    time.sleep(2 ** tentativa)
                    continue
                raise TesouroIndisponivel(f"Falha ao baixar os preços do Tesouro: {erro}") from erro
        if resposta.status_code == 304:
            return False
        if resposta.status_code != 200:
            raise TesouroIndisponivel(f"Falha ao baixar os preços do Tesouro: HTTP {resposta.status_code}")
        conteudo = resposta.content
        interpretar(conteudo)  # não substitui um cache bom por um arquivo inválido
        caminho.parent.mkdir(parents=True, exist_ok=True)
        temporario = caminho.with_suffix(".tmp")
        temporario.write_bytes(conteudo)
        os.replace(temporario, caminho)
        modificado = resposta.headers.get("Last-Modified")
        if modificado:
            try:
                instante = parsedate_to_datetime(modificado).timestamp()
                os.utime(caminho, (instante, instante))
            except (TypeError, ValueError):
                pass
        log.info("Preços do Tesouro Direto baixados (%d bytes)", len(conteudo))
        return True


def catalogo(baixar_se_ausente: bool = True) -> Catalogo:
    global _cache, _falha_download
    caminho = caminho_cache()
    if not caminho.is_file() and baixar_se_ausente:
        falha = _falha_download
        if falha and time.time() - falha[0] < _ESPERA_APOS_FALHA_S:
            raise TesouroIndisponivel(falha[1])
        try:
            baixar()
        except TesouroIndisponivel as erro:
            _falha_download = (time.time(), str(erro))
            raise
        _falha_download = None
    if not caminho.is_file():
        raise TesouroIndisponivel(
            "Preços do Tesouro ainda não baixados: verifique a conexão e rode 'Tesouro Direto' em Atualizações"
        )
    with _trava_catalogo:
        info = caminho.stat()
        chave = (info.st_mtime_ns, info.st_size)
        if _cache is None or _cache[0] != chave:
            _cache = (chave, interpretar(caminho.read_bytes()))
        return _cache[1]


def atualizado_em() -> datetime | None:
    caminho = caminho_cache()
    return datetime.fromtimestamp(caminho.stat().st_mtime) if caminho.is_file() else None


# ---------- Ativos do Tesouro e cotações ----------

def ativo_do_titulo(sessao: Session, tipo: str, vencimento: date, criar: bool = True) -> Ativo | None:
    """Um ativo por título (tipo + vencimento); criado na primeira aplicação."""
    if tipo not in TIPOS_TESOURO:
        raise ValueError(f"Título do Tesouro desconhecido: {tipo}")
    existente = sessao.scalar(
        select(Ativo).where(Ativo.tesouro_tipo == tipo, Ativo.data_vencimento == vencimento).order_by(Ativo.id).limit(1)
    )
    if existente is not None or not criar:
        return existente
    base = codigo(tipo, vencimento)
    candidatos = [base, f"{base}-{vencimento:%m}", *(f"{base}-{n}" for n in range(2, 50))]
    usados = set(sessao.scalars(select(Ativo.ticker).where(Ativo.ticker.like(f"{base}%"))))
    ticker = next(c for c in candidatos if c not in usados)
    ativo = Ativo(
        ticker=ticker, nome=nome(tipo, vencimento), classe="R.FIXA", moeda="BRL", mercado=None,
        cotacao_automatica=False, tesouro_tipo=tipo, data_vencimento=vencimento, isento_ir=False, liquidez_diaria=True,
    )
    sessao.add(ativo)
    sessao.flush()
    return ativo


def preco_do_ativo(ativo: Ativo, dia: date, cat: Catalogo | None = None) -> Preco | None:
    if not ativo.tesouro_tipo or ativo.data_vencimento is None:
        return None
    cat = cat or catalogo(baixar_se_ausente=False)
    return cat.preco(ativo.tesouro_tipo, ativo.data_vencimento, dia)


def gravar_cotacoes(sessao: Session, ativos: list[Ativo] | None = None, cat: Catalogo | None = None) -> dict[str, str]:
    """PU de venda diário dos títulos com lançamentos, desde a primeira aplicação (incremental)."""
    if ativos is None:
        ativos = list(sessao.scalars(select(Ativo).where(Ativo.tesouro_tipo.is_not(None))))
    ativos = [a for a in ativos if a.tesouro_tipo and a.data_vencimento]
    if not ativos:
        return {}
    cat = cat or catalogo(baixar_se_ausente=False)
    inicios = dict(sessao.execute(
        select(Operacao.ativo_id, func.min(Operacao.data))
        .where(Operacao.ativo_id.in_([a.id for a in ativos])).group_by(Operacao.ativo_id)
    ).all())
    gravadas = dict(sessao.execute(
        select(Cotacao.ativo_id, func.max(Cotacao.data))
        .where(Cotacao.ativo_id.in_([a.id for a in ativos]), Cotacao.fonte == FONTE).group_by(Cotacao.ativo_id)
    ).all())
    atualizados = {}
    for ativo in ativos:
        serie = cat.serie(ativo.tesouro_tipo, ativo.data_vencimento)
        inicio = inicios.get(ativo.id)
        if serie is None or inicio is None:
            continue
        ultima = gravadas.get(ativo.id)
        # Reescreve alguns dias: o arquivo do Tesouro pode corrigir o último pregão publicado.
        desde = max(inicio, date.fromordinal(ultima.toordinal() - 7)) if ultima else inicio
        primeiro = serie.preco(desde)
        precos = serie.pus_venda(primeiro.data if primeiro else desde)
        if precos:
            gravar_precos(sessao, ativo.id, precos, FONTE)
            atualizados[ativo.ticker] = FONTE
    sessao.commit()
    return atualizados


@dataclass
class ResultadoTesouro:
    baixado: bool | None = None
    data_base: date | None = None
    atualizados: dict[str, str] = field(default_factory=dict)
    falhas: list[str] = field(default_factory=list)

    def resumo(self) -> str:
        partes = []
        if self.data_base:
            partes.append(f"preços de {self.data_base:%d/%m/%Y}" + (" (novo arquivo)" if self.baixado else ""))
        partes.append(f"{len(self.atualizados)} título(s) em carteira atualizados")
        if self.falhas:
            partes.append("falha: " + "; ".join(self.falhas))
        return "; ".join(partes)


def atualizar(sessao: Session) -> ResultadoTesouro:
    resultado = ResultadoTesouro()
    try:
        resultado.baixado = baixar()
    except TesouroIndisponivel as erro:
        resultado.falhas.append(str(erro))
    try:
        cat = catalogo(baixar_se_ausente=False)
        resultado.data_base = cat.data_base
        resultado.atualizados = gravar_cotacoes(sessao, cat=cat)
    except TesouroIndisponivel as erro:
        if str(erro) not in resultado.falhas:
            resultado.falhas.append(str(erro))
    return resultado


def cache_desatualizado(horas: int = 20) -> bool:
    caminho = caminho_cache()
    return not caminho.is_file() or time.time() - caminho.stat().st_mtime > horas * 3600


# ---------- Cupons e vencimento ----------

def _somar_meses(dia: date, meses: int) -> date:
    total = dia.year * 12 + dia.month - 1 + meses
    return dia.replace(year=total // 12, month=total % 12 + 1)


def datas_cupom(vencimento: date, depois_de: date, ate: date) -> list[date]:
    """Datas de juros semestrais no intervalo (depois_de, ate]; a última coincide com o vencimento."""
    datas, k = [], 0
    while True:
        dia = _somar_meses(vencimento, -6 * k)
        if dia <= depois_de:
            break
        if dia <= ate:
            datas.append(dia)
        k += 1
    return sorted(datas)


def cupom_estimado(tipo: str, dia: date) -> Decimal | None:
    """Cupom por título: exato no prefixado com juros; no IPCA+ com juros, VNA x (1,06^0,5 - 1)."""
    if tipo == "Tesouro Prefixado com Juros Semestrais":
        return CUPOM_PREFIXADO_JUROS
    if tipo == "Tesouro IPCA+ com Juros Semestrais":
        vna = vna_ipca(dia)
        return (vna * _FATOR_CUPOM_IPCA).quantize(Decimal("0.000001")) if vna else None
    return None


# VNA da NTN-B: R$ 1.000 em 15/07/2000, atualizado no dia 15 de cada mês pelo IPCA do mês anterior.
_FATOR_CUPOM_IPCA = Decimal("0.029563")
_INICIO_VNA_IPCA = date(2000, 7, 1)
_ipca: tuple[float, dict[date, Decimal] | None] | None = None
_trava_ipca = threading.Lock()


def _serie_ipca(ate: date) -> dict[date, Decimal] | None:
    """IPCA mensal (% a.m.) desde jul/2000 pelo SGS/BCB; cache de 12 h e, após falha, nova tentativa em 15 min."""
    global _ipca
    from ..providers import indices

    with _trava_ipca:
        agora = time.time()
        if _ipca is not None:
            instante, serie = _ipca
            validade = 12 * 3600 if serie is not None else 15 * 60
            if agora - instante < validade and (serie is None or max(serie) >= ate):
                return serie
        try:
            mensal = indices.serie_sgs(indices.SERIES_MENSAIS["ipca"], _INICIO_VNA_IPCA, ate)
            serie = {d.replace(day=1): v for d, v in mensal.items()}
        except indices.ErroIndice as erro:
            log.warning("IPCA para o VNA da NTN-B indisponível: %s", erro)
            serie = None
        _ipca = (agora, serie)
        return serie


def vna_ipca(dia: date) -> Decimal | None:
    ultimo_mes = _somar_meses(dia.replace(day=1), -1 if dia.day >= 15 else -2)
    if ultimo_mes < _INICIO_VNA_IPCA:
        return None
    serie = _serie_ipca(ultimo_mes)
    if not serie:
        return None
    vna, mes = Decimal(1000), _INICIO_VNA_IPCA
    while mes <= ultimo_mes:
        if mes not in serie:
            return None
        vna *= 1 + serie[mes] / 100
        mes = _somar_meses(mes, 1)
    return vna.quantize(Decimal("0.000001"))


def valor_no_vencimento(ativo: Ativo, cat: Catalogo | None) -> Decimal | None:
    """PU de resgate no vencimento: R$ 1.000 nos prefixados; nos demais, o último PU publicado (estimativa)."""
    if ativo.tesouro_tipo in ("Tesouro Prefixado", "Tesouro Prefixado com Juros Semestrais"):
        return VALOR_FACE_PREFIXADO
    serie = cat.serie(ativo.tesouro_tipo, ativo.data_vencimento) if cat and ativo.data_vencimento else None
    preco = serie.preco(ativo.data_vencimento) if serie else None
    return preco.pu_venda if preco else None
