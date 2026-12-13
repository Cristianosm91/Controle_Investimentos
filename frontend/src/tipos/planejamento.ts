import type { Ativo, Operacao } from "./nucleo";

// ---------- Planejamento e monitoramento ----------

export interface ItemRendaFixa {
  investidor_id: number;
  ativo_id: number;
  ticker: string;
  nome: string | null;
  classe: string;
  moeda: string;
  descricao: string;
  isento_ir: boolean;
  data_vencimento: string | null;
  dias_para_vencer: number | null;
  quantidade: number;
  custo: number;
  bruto: number;
  iof: number;
  ir: number;
  liquido: number;
  aliquota_ir: number | null;
  bruto_vencimento: number | null;
  liquido_vencimento: number | null;
  preco_unitario?: number | null;
  tesouro_tipo?: string | null;
  liquidez_diaria?: boolean | null;
  juros_recebidos?: number;
}

export interface RendaFixa {
  itens: ItemRendaFixa[];
  custo: number;
  bruto: number;
  impostos: number;
  liquido: number;
  liquido_vencimento: number | null;
}

export interface PrecoTesouro {
  tipo: string;
  vencimento: string;
  data: string;
  pu_compra: number | null;
  pu_venda: number | null;
  taxa_compra: number | null;
  taxa_venda: number | null;
}

export interface TituloTesouro extends PrecoTesouro {
  nome: string;
  codigo: string;
  com_juros: boolean;
  ativo_id: number | null;
}

export interface CatalogoTesouro {
  data_base: string;
  atualizado_em: string | null;
  titulos: TituloTesouro[];
}

export interface LoteResgate {
  data: string;
  quantidade: number;
  custo: number;
  bruto: number;
  dias: number;
  aliquota_iof: number;
  aliquota_ir: number;
  iof: number;
  ir: number;
}

export interface PreviaResgate {
  ativo_id: number;
  ticker: string;
  data: string;
  preco: number;
  preco_data: string | null;
  preco_fonte: string;
  quantidade: number;
  quantidade_disponivel: number;
  bruto: number;
  custo: number;
  rendimento: number;
  iof: number;
  ir: number;
  liquido: number;
  isento_ir: boolean;
  lotes: LoteResgate[];
  avisos: string[];
}

export interface PendenciaRendaFixa {
  tipo: "VENCIMENTO" | "CUPOM";
  investidor_id: number;
  ativo_id: number;
  ticker: string;
  nome: string | null;
  data: string;
  quantidade: number;
  preco_sugerido: number | null;
  valor_sugerido: number | null;
  ir_sugerido: number | null;
  descricao: string;
  corretora_id: number | null;
}

export interface AplicacaoCriada {
  ativo: Ativo;
  operacao: Operacao;
}

export interface SaldoRendaFixa {
  ativo_id: number;
  ticker: string;
  nome: string | null;
  descricao: string;
  calculado: boolean;
  quantidade: number;
  cota: number | null;
  saldo: number | null;
  ultima_atualizacao: string | null;
}

export interface ProventoAgenda {
  id: number;
  investidor_id: number;
  ticker: string;
  evento: string;
  data_com: string | null;
  data_pagamento: string;
  liquido: number;
}

export interface AgendaProventos {
  a_receber: ProventoAgenda[];
  total_a_receber: number;
  meses: { mes: string; confirmado: number; estimado: number }[];
  por_ativo: { ativo_id: number; ticker: string; classe: string; confirmado: number; estimado: number; total: number; yoc: number | null }[];
  total_12m: number;
  total_recebido_12m: number;
  media_mensal: number;
  yoc_atual: number | null;
  yoc_projetado: number | null;
}

export interface HistoricoLancamento {
  id: number;
  entidade: "operacao" | "provento" | "movcaixa";
  registro_id: number;
  acao: "criado" | "alterado" | "excluido";
  investidor_id: number | null;
  ativo_id: number | null;
  ocorrido_em: string;
  anterior: Record<string, unknown> | null;
  novo: Record<string, unknown> | null;
}

export interface LoteImportacao {
  id: number;
  tipo: string;
  arquivo: string | null;
  investidor_id: number | null;
  criado_em: string;
  desfeito_em: string | null;
  operacoes: number;
  proventos: number;
  caixa: number;
}

export interface Verificacao {
  codigo: string;
  titulo: string;
  severidade: "erro" | "aviso" | "info";
  descricao: string;
  link: string | null;
  itens: string[];
  fingerprint: string;
  operacao_ids: number[];
  provento_ids: number[];
  caixa_ids: number[];
  ativo_ids: number[];
  investidor_ids: number[];
  status: "aberto" | "tratado" | "resolvido";
  tratado_em: string | null;
}

export interface ExposicaoCorretora {
  corretora: string;
  valor: number;
  ativos: number;
}

export interface Alerta {
  codigo: string;
  severidade: "alta" | "media" | "info";
  titulo: string;
  detalhe: string;
  link: string | null;
}

export type TipoMeta = "PATRIMONIO" | "RENDA";

export interface Meta {
  id: number;
  nome: string;
  tipo: TipoMeta;
  valor_alvo: number;
  data_alvo: string;
  aporte_mensal: number;
  rentabilidade_aa: number;
  rendimento_aa: number | null;
  investidores: number[] | null;
  valor_atual: number;
  progresso: number;
  meses_restantes: number;
  projetado_pessimista: number;
  projetado_base: number;
  projetado_otimista: number;
  atinge: boolean;
  data_estimada: string | null;
  aporte_necessario: number;
  rendimento_usado: number | null;
  serie: { mes: string; pessimista: number; base: number; otimista: number }[];
}

/** GET /investidores/{id}/exclusao — prévia da exclusão completa (PRI-001). */
export interface PreviaExclusaoInvestidor {
  investidor: { id: number; nome: string };
  /** Quantidade de registros por rótulo legível (ex.: "Operações": 12). */
  contagens: Record<string, number>;
  backup_disponivel: boolean;
}

/** DELETE /investidores/{id}/completo — resultado da exclusão completa. */
export interface ResultadoExclusaoInvestidor {
  backup: string;
  removidos: Record<string, number>;
}