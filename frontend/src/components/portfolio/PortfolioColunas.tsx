import type { Dimensao } from "../../components/Exposicao";
import { ValorComConta } from "../../components/AjudaTabela";
import { SeloCotacaoAntiga } from "../../components/SeloCotacaoAntiga";
import { classeSinal, data, moeda, numero, percentual } from "../../formato";
import type { Posicao } from "../../tipos";


export const AGRUPAMENTOS: Dimensao[] = ["estrategia", "book", "carteira", "classe", "exposicao", "tipo_fii", "setor", "moeda"];
export const AJUDAS_COLUNAS: Record<string, string> = {
  peso: "Valor de mercado da posição dividido pelo valor de mercado total das posições consideradas.",
  pm_contabil: "PM contábil: custo da posição ÷ quantidade, com bonificações pelo custo atribuído; é usado no IR.",
  pm_real: "PM real: capital efetivamente investido ÷ quantidade, considerando apenas o dinheiro desembolsado.",
  pm_ajustado: "PM ajustado: PM contábil menos proventos líquidos e aluguel recebidos, divididos pela quantidade.",
  custo_contabil: "Custo contábil atual da posição, calculado a partir das operações registradas e dos ajustes aplicáveis.",
  custo_real: "Custo real é o capital investido ainda associado às cotas atuais; considera somente o dinheiro desembolsado.",
  investido: "Capital efetivamente desembolsado que permanece associado às posições abertas.",
  valor_mercado: "Valor atual da posição pela cotação disponível. Se não houver cotação, o valor fica indisponível.",
  lucro_aberto: "Diferença entre o valor de mercado atual da posição e o capital investido nela; o percentual divide o lucro pelo capital investido.",
  lucro_dia: "Variação do valor de mercado no dia, estimada pela variação percentual da cotação. Fica indisponível sem cotação ou variação diária.",
  proventos: "Soma histórica dos proventos líquidos recebidos pelo ativo.",
  proventos_12m: "Soma dos proventos líquidos recebidos nos últimos 365 dias.",
  aluguel: "Soma histórica dos rendimentos líquidos registrados como aluguel para este ativo.",
  aluguel_12m: "Soma dos rendimentos líquidos de aluguel recebidos nos últimos 365 dias.",
  yoc_12m: "Proventos líquidos pagos nos últimos 365 dias divididos pelo capital investido atual da posição.",
  tir_aa: "TIR anualizada calculada a partir das operações, dos proventos líquidos (incluindo aluguel) e do valor de mercado atual como valor final.",
  margem: "Diferença percentual entre o preço justo de referência selecionado e a cotação atual.",
  data_encerramento: "Data da operação que zerou a posição.",
  lucro_realizado: "Resultado das vendas (swing trade): valor recebido menos o preço médio das cotas vendidas, já descontadas as taxas.",
  resultado_total: "Resultado de swing trade + day trade + proventos + aluguel recebidos enquanto o ativo esteve na carteira.",
};

export type Coluna = {
  chave: string;
  titulo: string;
  valor: (p: Posicao) => number | string | null;
  render: (p: Posicao) => React.ReactNode;
  numerica?: boolean;
};

const lucroAbertoPct = (p: Posicao) =>
  p.lucro_aberto !== null && p.valor_investido ? p.lucro_aberto / p.valor_investido : null;
const pmReal = (p: Posicao) => p.quantidade ? p.valor_investido / p.quantidade : null;
const pmAjustado = (p: Posicao) =>
  p.quantidade ? p.preco_medio - (p.proventos + p.aluguel) / p.quantidade : null;

function Sinal({ valor, children }: { valor: number | null; children: React.ReactNode }) {
  return <span className={classeSinal(valor)}>{children}</span>;
}

/** Câmbio implícito no valor de mercado (BRL = 1). */
const cambioImplicito = (p: Posicao) =>
  p.moeda === "BRL" || !p.cotacao || !p.quantidade || p.valor_mercado === null ? 1 : p.valor_mercado / (p.quantidade * p.cotacao);

const resultadoEncerrada = (p: Posicao) => p.lucro_realizado + p.lucro_daytrade + p.proventos + p.aluguel;

export function colunas(
  total: number,
  nomes: Map<number, string>,
  porInvestidor: boolean,
  defasadas: Set<number>,
  abrirMemoria: (p: Posicao) => void,
): Coluna[] {
  const botaoCalculo = (p: Posicao) => (
    <button
      type="button"
      className="botao-calculo"
      aria-label="Ver cálculo do preço médio"
      title="Ver cálculo"
      onClick={() => abrirMemoria(p)}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <line x1="8" y1="6" x2="16" y2="6" />
        <line x1="8" y1="10" x2="8.01" y2="10" />
        <line x1="12" y1="10" x2="12.01" y2="10" />
        <line x1="16" y1="10" x2="16.01" y2="10" />
        <line x1="8" y1="14" x2="8.01" y2="14" />
        <line x1="12" y1="14" x2="12.01" y2="14" />
        <line x1="16" y1="14" x2="16.01" y2="14" />
        <line x1="8" y1="18" x2="8.01" y2="18" />
        <line x1="12" y1="18" x2="12.01" y2="18" />
        <line x1="16" y1="18" x2="16.01" y2="18" />
      </svg>
    </button>
  );
  const lista: Coluna[] = [
    {
      chave: "ticker",
      titulo: "Ativo",
      valor: (p) => p.ticker,
      render: (p) => (
        <div>
          <strong>{p.ticker}</strong>
          <div className="sutil texto-limitado">{p.nome}</div>
        </div>
      ),
    },
    { chave: "classe", titulo: "Classe", valor: (p) => p.classe, render: (p) => p.classe },
    {
      chave: "peso",
      titulo: "Peso",
      numerica: true,
      valor: (p) => (p.valor_mercado ?? 0) / (total || 1),
      render: (p) => percentual((p.valor_mercado ?? 0) / (total || 1)),
    },
    { chave: "quantidade", titulo: "Qtd", numerica: true, valor: (p) => p.quantidade, render: (p) => numero(p.quantidade, 8) },
    {
      chave: "pm_contabil",
      titulo: "PM contábil",
      numerica: true,
      valor: (p) => p.preco_medio,
      render: (p) => (
        <span className="ativo-ticker-linha">
          <strong>{moeda(p.preco_medio)}</strong>
          {botaoCalculo(p)}
        </span>
      ),
    },
    {
      chave: "pm_real",
      titulo: "PM real",
      numerica: true,
      valor: pmReal,
      render: (p) => pmReal(p) === null ? moeda(null) : (
        <ValorComConta
          rotulo={`Preço médio real ${moeda(pmReal(p))}`}
          formula="PM real = capital investido ÷ quantidade (só dinheiro desembolsado)"
          conta={`${moeda(p.valor_investido)} ÷ ${numero(p.quantidade, 8)} = ${moeda(pmReal(p))}`}
        >
          {moeda(pmReal(p))}
        </ValorComConta>
      ),
    },
    {
      chave: "pm_ajustado",
      titulo: "PM ajustado",
      numerica: true,
      valor: pmAjustado,
      render: (p) => pmAjustado(p) === null ? moeda(null) : (
        <ValorComConta
          rotulo={`Preço médio ajustado ${moeda(pmAjustado(p))}`}
          formula="PM ajustado = PM contábil − (proventos + aluguel recebidos) ÷ quantidade"
          conta={`${moeda(p.preco_medio)} − (${moeda(p.proventos)} + ${moeda(p.aluguel)}) ÷ ${numero(p.quantidade, 8)} = ${moeda(pmAjustado(p))}`}
        >
          {moeda(pmAjustado(p))}
        </ValorComConta>
      ),
    },
    {
      chave: "cotacao",
      titulo: "Cotação",
      numerica: true,
      valor: (p) => p.cotacao,
      render: (p) => (
        <>
          <span title={p.cotacao_fonte ? `${p.cotacao_fonte} · ${data(p.cotacao_data)}` : "sem cotação"}>
            {moeda(p.cotacao, p.moeda)}
          </span>
          {defasadas.has(p.ativo_id) && p.cotacao_data && (
            <div>
              <SeloCotacaoAntiga dataCotacao={p.cotacao_data} />
            </div>
          )}
        </>
      ),
    },
    {
      chave: "custo_contabil",
      titulo: "Custo contábil",
      numerica: true,
      valor: (p) => p.custo,
      render: (p) => (
        <ValorComConta
          rotulo={`Custo contábil ${moeda(p.custo)}`}
          formula="Custo contábil = PM contábil × quantidade"
          conta={`${moeda(p.preco_medio)} × ${numero(p.quantidade, 8)} = ${moeda(p.custo)}`}
        >
          <strong>{moeda(p.custo)}</strong>
        </ValorComConta>
      ),
    },
    {
      chave: "custo_real",
      titulo: "Custo real",
      numerica: true,
      valor: (p) => p.valor_investido,
      render: (p) => (
        <ValorComConta
          rotulo={`Custo real (capital investido) ${moeda(p.valor_investido)}`}
          formula="Custo real = desembolso ainda associado às cotas atuais (quantidade × PM real)"
          conta={`${numero(p.quantidade, 8)} × ${p.quantidade ? numero(pmReal(p), 6) : "—"} = ${moeda(p.valor_investido)}`}
          nota="Calculado com o preço médio com todas as casas decimais."
        >
          {moeda(p.valor_investido)}
        </ValorComConta>
      ),
    },
    {
      chave: "investido",
      titulo: "Investido",
      numerica: true,
      valor: (p) => p.valor_investido,
      render: (p) => moeda(p.valor_investido),
    },
    {
      chave: "valor_mercado",
      titulo: "Mercado",
      numerica: true,
      valor: (p) => p.valor_mercado,
      render: (p) =>
        p.valor_mercado === null ? (
          moeda(p.valor_mercado)
        ) : (
          <ValorComConta
            rotulo={`Valor de mercado ${moeda(p.valor_mercado)}`}
            formula={p.moeda === "BRL" ? "Mercado = quantidade × cotação" : "Mercado = quantidade × cotação × câmbio"}
            conta={`${numero(p.quantidade, 8)} × ${moeda(p.cotacao, p.moeda)}${p.moeda === "BRL" ? "" : ` × ${numero(cambioImplicito(p), 4)}`} = ${moeda(p.valor_mercado)}`}
          >
            {moeda(p.valor_mercado)}
          </ValorComConta>
        ),
    },
    {
      chave: "lucro_dia",
      titulo: "Lucro dia",
      numerica: true,
      valor: (p) => p.lucro_dia,
      render: (p) => (
        <Sinal valor={p.lucro_dia}>
          {moeda(p.lucro_dia)}
          <div className="sutil">{percentual(p.variacao_dia_pct)}</div>
        </Sinal>
      ),
    },
    {
      chave: "lucro_aberto",
      titulo: "Lucro aberto",
      numerica: true,
      valor: (p) => p.lucro_aberto,
      render: (p) => (
        <Sinal valor={p.lucro_aberto}>
          {p.lucro_aberto === null || p.valor_mercado === null ? (
            moeda(p.lucro_aberto)
          ) : (
            <ValorComConta
              rotulo={`Lucro aberto ${moeda(p.lucro_aberto)}`}
              formula="Lucro aberto = mercado − capital investido; % = lucro ÷ capital investido"
              conta={`${moeda(p.valor_mercado)} − ${moeda(p.valor_investido)} = ${moeda(p.lucro_aberto)} (${percentual(lucroAbertoPct(p))})`}
            >
              {moeda(p.lucro_aberto)}
            </ValorComConta>
          )}
          <div className="sutil">{percentual(lucroAbertoPct(p))}</div>
        </Sinal>
      ),
    },
    {
      chave: "proventos",
      titulo: "Proventos total",
      numerica: true,
      valor: (p) => p.proventos,
      render: (p) => (
        <>
          {moeda(p.proventos)}
          <div className="sutil">{percentual(p.valor_investido ? p.proventos / p.valor_investido : null)}</div>
        </>
      ),
    },
    {
      chave: "proventos_12m",
      titulo: "Proventos 12m",
      numerica: true,
      valor: (p) => p.proventos_12m,
      render: (p) => moeda(p.proventos_12m),
    },
    {
      chave: "aluguel",
      titulo: "Aluguel total",
      numerica: true,
      valor: (p) => p.aluguel,
      render: (p) => moeda(p.aluguel),
    },
    {
      chave: "aluguel_12m",
      titulo: "Aluguel 12m",
      numerica: true,
      valor: (p) => p.aluguel_12m,
      render: (p) => moeda(p.aluguel_12m),
    },
    {
      chave: "yoc_12m",
      titulo: "YoC 12m",
      numerica: true,
      valor: (p) => p.yoc_12m,
      render: (p) =>
        p.yoc_12m === null ? (
          percentual(p.yoc_12m)
        ) : (
          <ValorComConta
            rotulo={`YoC 12 meses ${percentual(p.yoc_12m)}`}
            formula="YoC = proventos líquidos dos últimos 12 meses ÷ capital investido"
            conta={`${moeda(p.proventos_12m)} ÷ ${moeda(p.valor_investido)} = ${percentual(p.yoc_12m)}`}
          >
            {percentual(p.yoc_12m)}
          </ValorComConta>
        ),
    },
    {
      chave: "tir_aa",
      titulo: "TIR a.a.",
      numerica: true,
      valor: (p) => p.tir_aa,
      render: (p) => <Sinal valor={p.tir_aa}>{percentual(p.tir_aa)}</Sinal>,
    },
    { chave: "setor", titulo: "Setor", valor: (p) => p.setor, render: (p) => <span className="sutil texto-limitado">{p.setor ?? "—"}</span> },
    { chave: "data_inicio", titulo: "Início", valor: (p) => p.data_inicio, render: (p) => data(p.data_inicio) },
    {
      chave: "data_encerramento",
      titulo: "Encerramento",
      valor: (p) => p.data_encerramento ?? null,
      render: (p) => data(p.data_encerramento),
    },
    {
      chave: "lucro_realizado",
      titulo: "Swing trade",
      numerica: true,
      valor: (p) => p.lucro_realizado,
      render: (p) => <Sinal valor={p.lucro_realizado}>{moeda(p.lucro_realizado)}</Sinal>,
    },
    {
      chave: "lucro_daytrade",
      titulo: "Day trade",
      numerica: true,
      valor: (p) => p.lucro_daytrade,
      render: (p) => <Sinal valor={p.lucro_daytrade}>{moeda(p.lucro_daytrade)}</Sinal>,
    },
    {
      chave: "resultado_total",
      titulo: "Resultado total",
      numerica: true,
      valor: resultadoEncerrada,
      render: (p) => (
        <Sinal valor={resultadoEncerrada(p)}>
          <ValorComConta
            rotulo={`Resultado total ${moeda(resultadoEncerrada(p))}`}
            formula="Resultado = swing trade + day trade + proventos + aluguel"
            conta={`${moeda(p.lucro_realizado)} + ${moeda(p.lucro_daytrade)} + ${moeda(p.proventos)} + ${moeda(p.aluguel)} = ${moeda(resultadoEncerrada(p))}`}
          >
            <strong>{moeda(resultadoEncerrada(p))}</strong>
          </ValorComConta>
        </Sinal>
      ),
    },
  ];
  if (porInvestidor) {
    lista.splice(1, 0, {
      chave: "investidor",
      titulo: "Investidor",
      valor: (p) => nomes.get(p.investidor_id ?? 0) ?? "",
      render: (p) => nomes.get(p.investidor_id ?? 0) ?? "—",
    });
  }
  return lista;
}

export type AbaPortfolio = "Resumo" | "Rentabilidade" | "Proventos" | "Valuation" | "Encerradas";
export const COLUNAS_ABAS: Record<Exclude<AbaPortfolio, "Valuation">, string[]> = {
  Resumo: ["ticker", "investidor", "classe", "setor", "peso", "quantidade", "pm_contabil", "cotacao", "investido", "valor_mercado", "lucro_aberto"],
  Rentabilidade: ["ticker", "investidor", "classe", "quantidade", "pm_contabil", "pm_real", "pm_ajustado", "custo_contabil", "custo_real", "valor_mercado", "lucro_dia", "lucro_aberto", "tir_aa"],
  Proventos: ["ticker", "investidor", "classe", "quantidade", "proventos", "proventos_12m", "aluguel", "aluguel_12m", "yoc_12m"],
  Encerradas: ["ticker", "investidor", "classe", "data_inicio", "data_encerramento", "lucro_realizado", "lucro_daytrade", "proventos", "aluguel", "resultado_total"],
};

export function FiltroClasses({
  classes,
  excluidas,
  setExcluidas,
}: {
  classes: string[];
  excluidas: string[];
  setExcluidas: (valor: string[]) => void;
}) {
  const visiveis = classes.filter((c) => !excluidas.includes(c));
  const resumo =
    excluidas.length === 0
      ? "Todas"
      : visiveis.length <= 2
        ? visiveis.join(", ") || "Nenhuma"
        : `Todas exceto ${excluidas.join(", ")}`;
  return (
    <details className="filtro-multi">
      <summary>Classes: {resumo}</summary>
      <div className="filtro-multi-opcoes">
        {classes.map((c) => (
          <div key={c} className="filtro-multi-linha">
            <label className="check">
              <input
                type="checkbox"
                checked={!excluidas.includes(c)}
                onChange={(e) => setExcluidas(e.target.checked ? excluidas.filter((x) => x !== c) : [...excluidas, c])}
              />
              {c}
            </label>
            <button type="button" className="link" onClick={() => setExcluidas(classes.filter((x) => x !== c))}>
              só esta
            </button>
          </div>
        ))}
        <button type="button" className="link" onClick={() => setExcluidas([])} disabled={!excluidas.length}>
          Mostrar todas
        </button>
      </div>
    </details>
  );
}

