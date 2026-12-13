"""Importação de relatórios da B3 e de planilhas personalizadas (.xlsx ou TSV colado).

Fluxo: `analisar` monta a prévia (nada é gravado); `importar` reanalisa o mesmo arquivo e grava as linhas novas
(e as "verificar" escolhidas). Duplicidade é conferida contra tudo o que já existe (planilha, digitação ou
importação anterior) pela soma diária de quantidade/valor por ativo e evento — a planilha pode ter agrupado
execuções do mesmo dia — e por um hash por linha, que torna a reimportação idempotente.
"""

import re
import unicodedata
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal

from .. import corretoras as cadastro_corretoras

ORIGEM_B3 = "b3"
ORIGEM_PLANILHA_OPERACOES = "planilha_operacoes"
ORIGEM_PLANILHA_PROVENTOS = "planilha_proventos"
TAMANHO_MAXIMO = 10 * 1024 * 1024
_TOLERANCIA_VALOR = Decimal("0.05")


class ExtratoInvalido(Exception):
    pass


def _encontrar_corretora(indice, nome):
    try:
        return cadastro_corretoras.encontrar(indice, nome)
    except cadastro_corretoras.CorretoraAmbigua as erro:
        raise ExtratoInvalido(str(erro)) from erro


def _normalizar(texto) -> str:
    sem_acento = unicodedata.normalize("NFKD", str(texto or "")).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", sem_acento).strip().lower()


# Movimentação → provento (somente créditos).
_PROVENTOS = {
    "dividendo": "DIVIDENDO",
    "juros sobre capital proprio": "JSCP",
    "rendimento": "RENDIMENTO",
    # Provento repassado pelo tomador das ações emprestadas (BTC); a planilha usava "Reembolso de JSCP".
    "reembolso": "REEMBOLSO_JSCP",
}
# Movimentação → operação (somente créditos).
_OPERACOES_MOVIMENTACAO = {
    "amortizacao": "AMORTIZACAO",
    "desdobro": "DESDOBRAMENTO",
    "r.cap": "R_CAP",
    "restituicao de capital": "R_CAP",
}
_MOTIVOS_IGNORADOS = {
    "transferencia - liquidacao": "Liquidação de compra/venda: use o relatório de Negociação",
    "emprestimo": "Aluguel de ações (BTC): lance em Proventos → Aluguel",
    "grupamento": "Grupamento: lance manualmente (Desdobramento/Grupamento com quantidade negativa)",
    "bonificacao em ativos": "Bonificação: lance manualmente com o custo informado pela empresa",
    "fracao em ativos": "Fração de ativos: lance manualmente",
    "leilao de fracao": "Leilão de fração: lance manualmente como venda",
    "incorporacao": "Incorporação: lance manualmente (Transferência/Troca de ticker)",
    "atualizacao": "Atualização de posição: sem efeito financeiro",
    "transferencia": "Transferência de custódia: sem efeito financeiro",
    "cessao de direitos": "Direito de subscrição: lance manualmente",
    "cessao de direitos - solicitada": "Direito de subscrição: lance manualmente",
    "direito de subscricao": "Direito de subscrição: lance manualmente",
    "direitos de subscricao - exercido": "Subscrição: lance a compra manualmente",
    "direitos de subscricao - nao exercido": "Direito de subscrição não exercido: sem efeito",
    "recibo de subscricao": "Subscrição: lance a compra manualmente",
}
_MERCADOS_ACEITOS = {"mercado a vista", "mercado fracionario", "opcao de compra", "opcao de venda"}

_COLUNAS_NEGOCIACAO = {
    "data do negocio": "data", "tipo de movimentacao": "tipo", "mercado": "mercado", "instituicao": "instituicao",
    "codigo de negociacao": "codigo", "quantidade": "quantidade", "preco": "preco", "valor": "valor",
}
_COLUNAS_MOVIMENTACAO = {
    "entrada/saida": "sentido", "data": "data", "movimentacao": "movimentacao", "produto": "produto",
    "instituicao": "instituicao", "quantidade": "quantidade", "preco unitario": "preco", "valor da operacao": "valor",
}
# Relatório "Proventos recebidos": só créditos; o valor já é líquido.
_COLUNAS_PROVENTOS = {
    "produto": "produto", "pagamento": "data", "tipo de evento": "movimentacao", "instituicao": "instituicao",
    "quantidade": "quantidade", "preco unitario": "preco", "valor liquido": "valor",
}
_COLUNAS_PLANILHA_OPERACOES = {
    "ativo": "ticker", "classe": "classe", "date": "data", "evento": "evento", "qtd": "quantidade",
    "preco": "preco", "taxas": "taxas", "corretora": "instituicao", "irrf": "irrf", "moeda": "moeda",
}
_COLUNAS_OPCIONAIS = {"classe"}
_COLUNAS_PLANILHA_PROVENTOS = {
    "ativo": "ticker", "date": "data", "evento": "evento", "valor": "valor", "irrf": "irrf",
    "taxas": "taxas", "moeda": "moeda", "corretora": "instituicao", "date_com": "data_com",
    "observacao": "observacao",
}
_RELATORIOS = (
    ("NEGOCIACAO", _COLUNAS_NEGOCIACAO), ("MOVIMENTACAO", _COLUNAS_MOVIMENTACAO), ("PROVENTOS", _COLUNAS_PROVENTOS),
    ("PLANILHA_OPERACOES", _COLUNAS_PLANILHA_OPERACOES), ("PLANILHA_PROVENTOS", _COLUNAS_PLANILHA_PROVENTOS),
)
_EVENTOS_PLANILHA_PROVENTOS = {
    "dividendo": "DIVIDENDO",
    "jscp": "JSCP",
    "rendimento": "RENDIMENTO",
    "bonificacao": "BONIFICACAO",
    "btc": "ALUGUEL",
    "v.sob(bn)": "VENDA_BONIFICACAO",
    "reembolso": "REEMBOLSO",
    "cred.nao pago( jscp)": "CREDITO_NAO_PAGO_JSCP",
    "v.fracao": "VENDA_FRACAO",
}


@dataclass
class Linha:
    numero: int
    relatorio: str  # NEGOCIACAO | MOVIMENTACAO | PROVENTOS | PLANILHA_OPERACOES
    descricao: str
    data: date | None
    ticker: str | None
    tipo: str  # OPERACAO | PROVENTO | IGNORADA
    evento: str | None = None
    quantidade: Decimal = Decimal(0)
    preco: Decimal = Decimal(0)
    valor: Decimal = Decimal(0)
    taxas: Decimal = Decimal(0)
    irrf: Decimal = Decimal(0)
    moeda: str = "BRL"
    origem: str = ORIGEM_B3
    instituicao: str | None = None
    nome_produto: str | None = None
    classe: str | None = None
    daytrade: bool = False
    status: str = "novo"  # novo | duplicado | verificar | ignorado
    motivo: str | None = None
    hash: str | None = None
    evento_original: str | None = None
    campos: dict[str, str] = field(default_factory=dict)
    data_com: date | None = None
    observacao: str | None = None
    tesouro: tuple[str, date] | None = None  # (tipo, vencimento) de título do Tesouro Direto


@dataclass
class Previa:
    relatorio: str
    linhas: list[Linha]
    ativos_novos: dict[str, str] = field(default_factory=dict)
    corretoras_novas: list[str] = field(default_factory=list)
    comparacoes: list["Comparacao"] = field(default_factory=list)


@dataclass
class Comparacao:
    ticker: str
    data: date
    evento: str
    tipo: str
    status: str
    moeda: str | None
    quantidade_extrato: Decimal | None
    quantidade_existente: Decimal | None
    diferenca_quantidade: Decimal | None
    valor_extrato: Decimal | None
    valor_existente: Decimal | None
    diferenca_valor: Decimal | None
    observacao: str



@dataclass
class Resultado:
    operacoes: int = 0
    proventos: int = 0
    ativos_criados: list[str] = field(default_factory=list)
    corretoras_criadas: list[str] = field(default_factory=list)
    lote_id: int | None = None


