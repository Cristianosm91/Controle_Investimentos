export interface Grupo {
  id: number;
  nome: string;
}

export interface Investidor {
  id: number;
  nome: string;
  cpf_mascarado: string | null;
  grupo_id: number | null;
  cor: string;
  ativo: boolean;
}

export interface Posicao {
  investidor_id: number | null;
  ativo_id: number;
  ticker: string;
  nome: string | null;
  classe: string;
  setor: string | null;
  subsetor: string | null;
  moeda: string;
  quantidade: number;
  preco_medio: number;
  custo: number;
  valor_investido: number;
  cotacao: number | null;
  cotacao_data: string | null;
  cotacao_fonte: string | null;
  variacao_dia_pct: number | null;
  valor_mercado: number | null;
  lucro_dia: number | null;
  lucro_aberto: number | null;
  lucro_realizado: number;
  lucro_daytrade: number;
  proventos: number;
  aluguel: number;
  proventos_12m: number | null;
  aluguel_12m: number;
  yoc_12m: number | null;
  tir_aa: number | null;
  data_inicio: string | null;
  book: string | null;
  estrategia: string | null;
  carteira: string | null;
  data_encerramento?: string | null;
  classe_exposicao?: string | null;
  tipo_fii?: string | null;
  tipo_fii_inferido?: boolean;
}

export interface PassoPrecoMedio {
  operacao_id: number;
  investidor_id: number;
  data: string;
  evento: string;
  daytrade: boolean;
  preco: number;
  cambio: number;
  quantidade: number;
  custo: number;
  lucro_realizado: number;
  quantidade_depois: number;
  custo_depois: number;
  preco_medio_depois: number | null;
}

export interface MemoriaPrecoMedio {
  ativo_id: number;
  ticker: string;
  moeda: string;
  investidores: number;
  quantidade: number;
  custo: number;
  preco_medio: number | null;
  passos: PassoPrecoMedio[];
}

export interface ValorInvestido {
  valor_investido: number;
  valor_investido_posicoes_abertas: number;
}

export interface Operacao {
  id: number;
  investidor_id: number;
  ativo_id: number;
  ticker: string;
  corretora_id: number | null;
  corretora: string | null;
  data: string;
  evento: string;
  quantidade: number;
  preco: number;
  taxas: number;
  irrf: number;
  moeda: string;
  cambio: number;
  cripto_valor_original: number | null;
  cripto_cambio_usd: number | null;
  cripto_cambio_usd_data_moeda: string | null;
  cripto_cambio_usd_data_usd: string | null;
  cripto_cambio_usd_fonte: string | null;
  cripto_valor_usd: number | null;
  taxas_moeda: string | null;
  taxas_cambio_brl: number | null;
  taxas_cambio_usd: number | null;
  taxas_cambio_usd_data_moeda: string | null;
  taxas_cambio_usd_data_usd: string | null;
  taxas_cambio_usd_fonte: string | null;
  taxas_valor_usd: number | null;
  daytrade: boolean;
  observacao: string | null;
  origem: string;
  transferencia_pareada_id: number | null;
  ticker_transferencia: string | null;
}

export interface OperacaoConciliacao {
  id: number;
  data: string;
  evento: string;
  quantidade: number;
  preco: number;
  taxas: number;
  irrf: number;
  moeda: string;
  cambio: number;
  origem: string;
  observacao: string | null;
}

export interface ConciliacaoPosicao {
  ticker: string;
  data_referencia: string;
  quantidade_informada: number;
  custo_informado: number;
  preco_medio_informado: number | null;
  quantidade_calculada: number;
  custo_calculado: number;
  preco_medio_calculado: number | null;
  diferenca_quantidade: number;
  diferenca_custo: number;
  diferenca_preco_medio: number | null;
  operacoes_total: number;
  operacoes: OperacaoConciliacao[];
}

export interface Provento {
  id: number;
  investidor_id: number;
  ativo_id: number;
  ticker: string;
  corretora_id: number | null;
  corretora: string | null;
  data_pagamento: string;
  data_com: string | null;
  evento: string;
  valor: number;
  irrf: number;
  taxas: number;
  moeda: string;
  cambio: number;
  observacao: string | null;
}

export interface Pagina<T> {
  total: number;
  itens: T[];
}

export interface MovCaixa {
  id: number;
  investidor_id: number;
  corretora_id: number | null;
  corretora: string | null;
  data: string;
  evento: string;
  valor: number;
  moeda: string;
  observacao: string | null;
  origem: string;
}

export interface Ativo {
  id: number;
  ticker: string;
  nome: string | null;
  classe: string;
  setor: string | null;
  subsetor: string | null;
  moeda: string;
  mercado: string | null;
  cotacao_automatica: boolean;
  indexador: string | null;
  indexador_pct: number | null;
  taxa_aa: number | null;
  data_base: string | null;
  cnpj: string | null;
  coingecko_id: string | null;
  data_vencimento: string | null;
  isento_ir: boolean;
  classe_exposicao?: string | null;
  tipo_fii?: string | null;
  tesouro_tipo?: string | null;
  liquidez_diaria?: boolean | null;
}

export interface AtivoFiltro {
  id: number;
  ticker: string;
  nome: string | null;
  classe: string;
  mercado_tipo: "BRASIL" | "EUA" | "CRIPTO" | null;
}

export interface MoedaCripto {
  id: string;
  ticker: string;
  nome: string;
}

export interface ItemCripto {
  ativo_id: number;
  ticker: string;
  nome: string | null;
  coingecko_id: string | null;
  preco_usd: number | null;
  preco_brl: number | null;
  market_cap_usd: number | null;
  variacao_24h: number | null;
  variacao_7d: number | null;
  variacao_30d: number | null;
  fonte: string | null;
  atualizado_em: string | null;
  quantidade: number;
  preco_medio_brl: number;
  investido_brl: number;
  mercado_brl: number | null;
  lucro_aberto_brl: number | null;
  preco_visualizacao: number | null;
  preco_medio_visualizacao: number | null;
  investido_visualizacao: number | null;
  mercado_visualizacao: number | null;
  lucro_aberto_visualizacao: number | null;
}

export interface PainelCripto {
  itens: ItemCripto[];
  cambio_usd_brl: number | null;
  cambio_data: string | null;
  avisos: string[];
  moeda_visualizacao: string;
  cambio_usd_visualizacao: number | null;
  cambio_data_visualizacao: string | null;
}

export interface CambioCriptoMoeda {
  moeda: string;
  cambio_brl: number | null;
  cambio_usd: number | null;
  data_moeda: string | null;
  data_usd: string | null;
}

export interface CambioCripto {
  data_solicitada: string;
  moedas: CambioCriptoMoeda[];
  avisos: string[];
}

export interface MonitorCripto {
  meses: {
    investidor_id: number;
    investidor: string;
    competencia: string;
    vendas_brl: number;
    ganhos_brl: number | null;
    perdas_brl: number | null;
    resultado_brl: number | null;
    limite_brl: number;
    saldo_limite_brl: number;
    acima_limite: boolean;
  }[];
  avisos: string[];
}

export interface PontoCripto {
  instante: string;
  preco_usd: number;
}

export interface ItemRadar {
  ativo_id: number;
  ticker: string;
  nome: string | null;
  classe: string;
  moeda: string;
  tem_posicao: boolean;
  cotacao: number | null;
  cotacao_data: string | null;
  cotacao_fonte: string | null;
  variacao_1d_pct: number | null;
  variacao_7d_pct: number | null;
  variacao_14d_pct: number | null;
  drawdown_60d_pct: number | null;
  minimo_52s: number | null;
  maximo_52s: number | null;
  preco_teto_graham: number | null;
  upside_graham_pct: number | null;
  preco_lucro: number | null;
  preco_valor_patrimonial: number | null;
  dividend_yield: number | null;
  roe: number | null;
  roic: number | null;
  fii_ffo_yield: number | null;
  data_ref_fundamentos: string | null;
  yoc_12m: number | null;
  preco_alvo: number | null;
  atingiu_alvo: boolean;
}

export interface ParcelaLucro {
  categoria: "aberto" | "swing" | "daytrade" | "proventos";
  rotulo: string;
  valor: number | null;
}

export interface EventoStatus {
  id: number;
  ativo_id: number;
  ticker: string;
  data: string;
  tipo: "operacao" | "provento";
  evento: string;
  rotulo: string;
  investidor_id: number;
  quantidade: number | null;
  preco: number | null;
  valor_brl: number | null;
  moeda: string;
  daytrade: boolean;
  participacao: number;
}

