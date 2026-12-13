import type { EventoStatus, ParcelaLucro } from "./nucleo";

export interface StatusAtivo {
  escopo: "ativo" | "carteira" | "book";
  escopo_id: number;
  nome: string;
  ativos: number;
  investido: number;
  mercado: number | null;
  lucro_aberto: number | null;
  lucro_swing: number;
  lucro_daytrade: number;
  proventos_total: number;
  proventos_12m: number;
  yoc_12m: number | null;
  lucro_total: number | null;
  distribuicao: ParcelaLucro[];
  total_eventos: number;
  eventos: EventoStatus[];
  limite: number;
  deslocamento: number;
}

export interface PremissasValuation {
  lpa: number | null;
  vpa: number | null;
  dividendo_anual: number | null;
  roe: number | null;
  payout: number | null;
  g: number | null;
  ke: number | null;
  pl_historico: number | null;
  pl_setor: number | null;
  fcfe_1: number | null;
  fcfe_2: number | null;
  fcfe_3: number | null;
  fcfe_4: number | null;
  fcfe_5: number | null;
}

export interface ModeloValuation {
  id: "graham" | "bazin" | "dcf_fcfe" | "gordon" | "pl_historico" | "pl_setor" | "pvp_justificado";
  rotulo: string;
  preco_justo: number | null;
  motivo: string | null;
}

export interface MesValuation {
  data: string;
  investido: number;
  mercado: number;
  fluxo: number;
  twr: number;
  twr_acumulado: number;
  sem_cotacao: boolean;
}

export interface Valuation {
  ativo_id: number;
  ticker: string;
  nome: string | null;
  classe: string;
  moeda: string;
  cotacao: number | null;
  cotacao_data: string | null;
  cotacao_fonte: string | null;
  fundamento_data: string | null;
  fundamento_fonte: string | null;
  premissas_salvas_em: string | null;
  premissas: PremissasValuation;
  modelos: ModeloValuation[];
  analise: {
    modelos_disponiveis: number;
    total_modelos: number;
    preco_mediano: number | null;
    upside_mediano: number | null;
  };
  rentabilidade: {
    data_referencia: string | null;
    tir_aa: number | null;
    tir_am: number | null;
    twr_acumulado: number | null;
    meses: MesValuation[];
  };
}

export interface CalculoValuation {
  calculado_em: string;
  cotacao: number | null;
  preco_mediano: number | null;
  upside: number | null;
  modelos_disponiveis: number;
  modelos: Record<ModeloValuation["id"], number | null>;
  premissas: PremissasValuation;
}

export interface HistoricoValuation {
  ativo_id: number;
  ticker: string;
  nome: string | null;
  classe: string;
  moeda: string;
  cotacao: number | null;
  cotacao_data: string | null;
  upside_atual: number | null;
  calculos: CalculoValuation[];
}

export interface Corretora {
  id: number;
  nome: string;
  cnpj: string | null;
  apelidos?: { nome: string }[];
}

export interface Ptax {
  moeda: string;
  data_solicitada: string;
  data_cotacao: string;
  compra: number;
  venda: number;
  fonte: string;
}

export interface Tarefa {
  nome: string;
  descricao: string;
  em_execucao: boolean;
  inicio: string | null;
  fim: string | null;
  sucesso: boolean | null;
  mensagem: string | null;
  duracao_s: number | null;
  proxima: string | null;
  /** "parcial" = concluída com falhas de fonte; ausente/null = ainda não executada (ou backend antigo). */
  status?: StatusTarefa | null;
}

export type StatusTarefa = "ok" | "parcial" | "falha";

export interface Backup {
  nome: string;
  tipo: "manual" | "automatico" | "antes-restauracao";
  tamanho: number;
  criado_em: string;
}

export interface Backups {
  disponivel: boolean;
  motivo: string | null;
  pasta: string | null;
  itens: Backup[];
}

export interface Restauracao {
  restaurado: string;
  revisao: string;
  copia_anterior: string;
}

export type StatusExtrato = "novo" | "duplicado" | "verificar" | "ignorado";

export interface LinhaExtrato {
  numero: number;
  descricao: string;
  data: string | null;
  ticker: string | null;
  tipo: "OPERACAO" | "PROVENTO" | "IGNORADA";
  evento: string | null;
  quantidade: number;
  preco: number;
  valor: number;
  moeda: string;
  campos: Record<string, string>;
  instituicao: string | null;
  daytrade: boolean;
  status: StatusExtrato;
  motivo: string | null;
}

export interface PreviaExtrato {
  relatorio: "NEGOCIACAO" | "MOVIMENTACAO" | "PROVENTOS" | "PLANILHA_OPERACOES" | "PLANILHA_PROVENTOS";
  linhas: LinhaExtrato[];
  ativos_novos: Record<string, string>;
  corretoras_novas: string[];
  comparacoes: ComparacaoExtrato[];
}

export interface ComparacaoExtrato {
  ticker: string;
  data: string;
  evento: string;
  tipo: "OPERACAO" | "PROVENTO";
  status: "duplicado" | "verificar";
  moeda: string | null;
  quantidade_extrato: number | null;
  quantidade_existente: number | null;
  diferenca_quantidade: number | null;
  valor_extrato: number | null;
  valor_existente: number | null;
  diferenca_valor: number | null;
  observacao: string;
}

export interface ResultadoExtrato {
  operacoes: number;
  proventos: number;
  ativos_criados: string[];
  corretoras_criadas: string[];
  lote_id: number | null;
}

export interface TotaisAluguel {
  bruto: number;
  taxas: number;
  irrf: number;
  liquido: number;
}

export interface ResumoAluguel {
  anos: number[];
  totais: TotaisAluguel;
  lancamentos: number;
  por_ativo: (TotaisAluguel & { ticker: string; lancamentos: number; ultimo: string })[];
  por_mes: (TotaisAluguel & { mes: string })[];
}

export interface ItemAluguel {
  data: string;
  ticker: string | null;
  raiz: string;
  valor: number;
  taxas: number;
  irrf: number;
  linhas: number[];
  status: "novo" | "duplicado" | "verificar" | "sem_ativo";
  motivo: string | null;
  hash: string;
}

export type Benchmark = "ibov" | "ifix" | "cdi" | "ipca";

export interface MesRentabilidade {
  aluguel: number;
  data: string;
  investido: number;
  mercado: number;
  proventos: number;
  lucro_trades: number;
  lucro_daytrade: number;
  fluxo: number;
  lucro: number;
  twr: number;
  twr_acumulado: number;
  retorno_simples: number | null;
  tir_am: number | null;
  sem_cotacao: number;
  ibov: number | null;
  ifix: number | null;
  cdi: number | null;
  ipca: number | null;
  ibov_acumulado: number | null;
  ifix_acumulado: number | null;
  cdi_acumulado: number | null;
  ipca_acumulado: number | null;
  real_acumulado: number | null;
}

export interface Janela {
  nome: string;
  inicio: string;
  twr: number | null;
  ibov: number | null;
  ifix: number | null;
  cdi: number | null;
  ipca: number | null;
  real: number | null;
}

export interface Resumo {
  data_referencia: string | null;
  patrimonio: number;
  investido: number;
  lucro_aberto: number;
  lucro_realizado: number;
  proventos_total: number;
  aluguel_total: number;
  proventos_12m: number;
  yoc_12m: number | null;
  tir_aa: number | null;
  tir_am: number | null;
  janelas: Janela[];
  proventos_mensais: [string, number][];
}

export interface ContaPeriodo {
  inicio: string;
  fim: string;
  patrimonio_inicial: number;
  patrimonio_final: number;
  compras: number;
  vendas: number;
  amortizacoes: number;
  transferencias: number;
  proventos: number;
  aluguel: number;
  aporte_liquido: number;
  capital_aplicado: number;
  resultado: number;
  valorizacao: number;
  retorno_simples: number | null;
  crescimento_patrimonio: number | null;
}

export interface RiscoPeriodo {
  meses: number;
  volatilidade_aa: number | null;
  sharpe: number | null;
  meses_sharpe: number;
  drawdown_maximo: number | null;
  drawdown_pico: string | null;
  drawdown_vale: string | null;
  drawdown_atual: number | null;
}

export interface AnaliseRentabilidade {
  meses: number;
  conta: ContaPeriodo;
  twr: number | null;
  twr_aa: number | null;
  tir_aa: number | null;
  cdi: number | null;
  ibov: number | null;
  ipca: number | null;
  risco: RiscoPeriodo;
  explicacao: string[];
  meses_sem_cotacao: number;
}

export interface MatrizProventos {
  titulo_linhas: string;
  linhas: string[];
  valores: number[][];
  totais_linha: number[];
  totais_mes: number[];
  total: number;
}

export interface Dominio {
  eventos_operacao: Record<string, string>;
  eventos_provento: Record<string, string>;
  eventos_caixa: Record<string, string>;
  moedas: string[];
  indexadores: Record<string, string>;
  categorias_carteira: string[];
  categorias_ir: Record<string, string>;
  grupos_prejuizo: Record<string, string>;
  tipos_fii?: Record<string, string>;
  tipos_tesouro?: string[];
}

