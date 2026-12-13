// ---------- Caixa / Alocação ----------

export interface SaldoCaixa {
  corretora_id: number | null;
  corretora: string | null;
  moeda: string;
  movimentacoes: number;
  operacoes: number;
  proventos: number;
  saldo: number;
  saldo_brl: number | null;
}

export interface CaixaSaldos {
  integrado_desde: string | null;
  total_brl: number;
  saldos: SaldoCaixa[];
}

export type SituacaoBanda = "abaixo" | "dentro" | "acima";

export interface GrupoAlocacao {
  nome: string;
  estrategia: string | null;
  peso_alvo: number;
  peso_atual: number;
  valor_atual: number;
  valor_alvo: number;
  ajuste: number;
  banda_inferior?: number | null;
  banda_superior?: number | null;
  situacao?: SituacaoBanda | null;
}

export interface ItemAlocacao {
  ativo_id: number;
  ticker: string;
  nome: string | null;
  classe: string;
  moeda: string;
  book: string;
  carteira: string | null;
  cotacao: number | null;
  preco_teto: number | null;
  acima_teto: boolean;
  peso_alvo: number;
  peso_atual: number;
  valor_atual: number;
  valor_alvo: number;
  ajuste: number;
  quantidade: number | null;
}

export interface CategoriaMetodologia {
  nome: string;
  valor_atual: number;
  peso_atual: number;
  peso_alvo?: number | null;
  banda_inferior?: number | null;
  banda_superior?: number | null;
  situacao?: SituacaoBanda | null;
}

export interface MetasMetodologia {
  nome: string;
  categorias: { nome: string; peso_alvo: number | null; banda_inferior?: number | null; banda_superior?: number | null }[];
}

export interface MetodologiaAlocacao {
  nome: string;
  categorias: CategoriaMetodologia[];
  total_atual: number;
  peso_total: number;
}

export interface Alocacao {
  total_atual: number;
  aporte: number;
  sobra: number;
  estrategias: GrupoAlocacao[];
  books: GrupoAlocacao[];
  ativos: ItemAlocacao[];
  metodologias?: MetodologiaAlocacao[];
  avisos: string[];
}

