// ---------- Configurações ----------

export interface Estrategia {
  id: number;
  nome: string;
  peso: number;
  ordem: number;
}

export interface Book {
  id: number;
  estrategia_id: number;
  nome: string;
  peso: number;
  ordem: number;
  classes: string[];
  banda_inferior?: number | null;
  banda_superior?: number | null;
}

export interface ExcecaoBook {
  ativo_id: number;
  ticker: string;
  books: [number, number][];
}

export interface CarteiraAtivo {
  ativo_id: number;
  ticker: string;
  peso: number | null;
  preco_teto: number | null;
  ranking: number | null;
  entra_preco_teto: boolean;
}

export interface Carteira {
  id: number;
  nome: string;
  categoria: string | null;
  ativa: boolean;
  ordem: number;
  ativos: CarteiraAtivo[];
}

export interface Parametros {
  caixa_data_inicio: string | null;
  caixa_no_portfolio: boolean;
  ir_ano_inicio: number | null;
  ir_bdr_como_acao: boolean;
  ir_daytrade_no_limite: boolean;
  ir_opcoes_no_limite: boolean;
  ir_outras_classes_no_limite: boolean;
  ir_subscricao_fii_isenta: boolean;
  alerta_desvio_pp: number | null;
  alerta_vencimento_dias: number | null;
  alerta_cotacao_dias: number | null;
}

export interface Cota {
  ativo_id: number;
  data: string;
  cota: number;
}

