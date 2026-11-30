"""Vocabulário de negócio compartilhado entre API, serviços e importador."""

# Convenção de sinal de `quantidade` (igual à planilha):
#   C, BONIFICACAO ............ > 0 (entra na posição pelo preço informado)
#   V, VENDA_SUBSCRICAO ....... < 0 (sai da posição)
#   DESDOBRAMENTO ............. +/- (só altera quantidade; custo total mantido)
#   TRANSFERENCIA ............. +/- (troca de ticker/incorporação; sai sem lucro, entra pelo custo)
#   AMORTIZACAO, CISAO ........ > 0 com preco <= 0 (reduz custo: quantidade x preco)
#   R_CAP ..................... = 0 com preco < 0 (restituição total reduz custo)
EVENTOS_OPERACAO: dict[str, str] = {
    "C": "Compra",
    "V": "Venda",
    "BONIFICACAO": "Bonificação",
    "DESDOBRAMENTO": "Desdobramento/Grupamento",
    "TRANSFERENCIA": "Transferência/Troca de ticker",
    "AMORTIZACAO": "Amortização",
    "CISAO": "Cisão",
    "R_CAP": "Restituição de capital",
    "VENDA_SUBSCRICAO": "Venda de direito de subscrição",
}

# Tipo de FII pela exposição real do fundo (usado em exposição e agrupamentos; não afeta IR).
TIPOS_FII: dict[str, str] = {
    "TIJOLO": "Tijolo",
    "PAPEL": "Papel",
    "HIBRIDO": "Híbrido",
    "FOF": "Fundo de fundos",
    "DESENVOLVIMENTO": "Desenvolvimento",
}

EVENTOS_PLANILHA_OPERACOES: dict[str, str] = {
    "C": "C",
    "COMPRA": "C",
    "IPO": "C",
    "SUB": "C",
    "V": "V",
    "VENDA": "V",
    "DT": "DAYTRADE",
    "BN": "BONIFICACAO",
    "BONIFICACAO": "BONIFICACAO",
    "S/I": "DESDOBRAMENTO",
    "DESDOBRAMENTO": "DESDOBRAMENTO",
    "GRUPAMENTO": "DESDOBRAMENTO",
    "TC": "TRANSFERENCIA",
    "AT": "TRANSFERENCIA",
    "AM": "AMORTIZACAO",
    "AMORTIZACAO": "AMORTIZACAO",
    "R.CAP": "R_CAP",
    "R CAP": "R_CAP",
    "RESTITUICAO DE CAPITAL": "R_CAP",
    "CISAO": "CISAO",
    "CISÃO": "CISAO",
    "V.SUB": "VENDA_SUBSCRICAO",
    "VENDA_SUBSCRICAO": "VENDA_SUBSCRICAO",
}

EVENTOS_PLANILHA_CODIGOS = (
    "C", "V", "DT", "IPO", "SUB", "BN", "S/I", "DESDOBRAMENTO", "GRUPAMENTO",
    "TC", "AT", "AM", "CISAO", "V.SUB", "R.CAP",
)

EVENTOS_PLANILHA_NAO_SUPORTADOS: dict[str, str] = {
    "BAIXA": "não há evento de baixa sem preço no processamento atual",
    "EX.OPC": "o exercício de opção exige vínculo com o ativo subjacente e preço de exercício",
    "TERMO": "operações a termo exigem controle de posição e liquidação próprio",
    "AJ.POS": "ajustes diários de contratos futuros não são representados pelo modelo de posição atual",
    "ISENTO": "isenção fiscal é um marcador tributário, não uma operação independente",
    "TAXA": "taxas avulsas exigem lançar custo sem alterar a quantidade da posição",
    "C.COTA": "come-cotas exige tratamento fiscal e ajuste de quantidade/custo não implementados",
    "DIVIDENDO": "é um provento e deve ser lançado no modelo de Proventos",
    "JSCP": "é um provento e deve ser lançado no modelo de Proventos",
    "RENDIMENTO": "é um provento e deve ser lançado no modelo de Proventos",
    "BONIFICAÇÃO": "é um provento em dinheiro e deve ser lançado no modelo de Proventos",
    "BTC": "é um provento de aluguel e deve ser lançado no modelo de Proventos",
    "ALUGUEL": "é um provento e deve ser lançado no modelo de Proventos",
    "V.FRAÇÃO": "é um provento e deve ser lançado no modelo de Proventos",
    "VFRAÇÃO": "é um provento e deve ser lançado no modelo de Proventos",
    "VFRACAO": "é um provento e deve ser lançado no modelo de Proventos",
    "REEMBOLSO": "é um provento e deve ser lançado no modelo de Proventos",
    "REEMBOLSO_JSCP": "é um provento e deve ser lançado no modelo de Proventos",
    "CRED.NÃO.PAGO": "é um provento e deve ser lançado no modelo de Proventos",
    "CRED.NÃO.PAGO (JSCP)": "é um provento e deve ser lançado no modelo de Proventos",
    "CRED.NAO.PAGO": "é um provento e deve ser lançado no modelo de Proventos",
    "AMORTIZAÇÃO": "é um provento e deve ser lançado no modelo de Proventos",
}

EVENTOS_PROVENTO: dict[str, str] = {
    "DIVIDENDO": "Dividendo",
    "JSCP": "Juros sobre capital próprio",
    "RENDIMENTO": "Rendimento",
    "BONIFICACAO": "Bonificação em dinheiro",
    "VENDA_BONIFICACAO": "Venda sobre bonificação",
    "CREDITO_NAO_PAGO_JSCP": "Crédito não pago (JSCP)",
    "VENDA_FRACAO": "Venda de fração",
    "REEMBOLSO": "Reembolso",
    "REEMBOLSO_JSCP": "Reembolso de JSCP",
    "AMORTIZACAO": "Amortização",
    "ALUGUEL": "Aluguel de ações (BTC)",
    "JUROS_RF": "Juros de renda fixa (cupom)",
}

EVENTOS_CAIXA: dict[str, str] = {
    "APORTE": "Aporte",
    "SAQUE": "Saque",
    "CREDITO": "Crédito",
    "DEBITO": "Débito",
}

# Convenção de sinal de `valor` no caixa: entradas > 0, saídas < 0.
EVENTOS_CAIXA_ENTRADA = frozenset({"APORTE", "CREDITO"})

MOEDAS = ("BRL", "USD", "EUR")
MOEDAS_CRIPTO = ("BRL", "USD", "EUR", "GBP")

# Indexadores da renda fixa automática (ativos personalizados).
INDEXADORES: dict[str, str] = {
    "CDI": "CDI",
    "SELIC": "SELIC",
    "IPCA": "IPCA +",
    "IGPM": "IGP-M +",
    "PRE": "Prefixado",
}

# Títulos do Tesouro Direto: nome oficial (como no Tesouro Transparente) → sigla usada no código do ativo.
TIPOS_TESOURO: dict[str, str] = {
    "Tesouro Selic": "SELIC",
    "Tesouro Prefixado": "PRE",
    "Tesouro Prefixado com Juros Semestrais": "PREJ",
    "Tesouro IPCA+": "IPCA",
    "Tesouro IPCA+ com Juros Semestrais": "IPCAJ",
    "Tesouro IGPM+ com Juros Semestrais": "IGPMJ",
    "Tesouro Renda+ Aposentadoria Extra": "RENDA",
    "Tesouro Educa+": "EDUCA",
}

CATEGORIAS_CARTEIRA = ("Conservador", "Arrojado", "Renda Passiva")

# ---------- Imposto de renda (renda variável) ----------

CATEGORIAS_IR: dict[str, str] = {
    "ACAO": "Ações (swing trade)",
    "BDR": "BDR",
    "ETF": "ETF Brasil",
    "OPCAO": "Opções",
    "DAYTRADE": "Day trade",
    "FII": "FII / Fiagro",
    "EXTERIOR": "Exterior",
}

# Prejuízo só compensa lucro do mesmo grupo: operações comuns, day trade, FII e exterior.
GRUPO_PREJUIZO: dict[str, str] = {
    "ACAO": "COMUM", "BDR": "COMUM", "ETF": "COMUM", "OPCAO": "COMUM",
    "DAYTRADE": "DAYTRADE", "FII": "FII", "EXTERIOR": "EXTERIOR",
}

GRUPOS_PREJUIZO: dict[str, str] = {
    "COMUM": "Operações comuns (ações, BDR, ETF, opções)",
    "DAYTRADE": "Day trade",
    "FII": "FII / Fiagro",
    "EXTERIOR": "Exterior",
}

APURACOES_IR = ("MENSAL", "ANUAL")

DARF_CODIGO_RV = "6015"
DARF_MINIMO = 10
