import { useQuery } from "@tanstack/react-query";
import { api, query } from "../api";
import { classeSinal, data, mesAno, moeda, numero, percentual, quantidadeMeses } from "../formato";
import type { AnaliseRentabilidade, RiscoPeriodo } from "../tipos";
import { AjudaIndicador } from "./AjudaIndicador";
import { Modal } from "./Modal";

export type FiltrosAnalise = Record<string, string | undefined>;

export function useAnalise(investidores: string | undefined, filtros: FiltrosAnalise, inicio?: string, ativo = true) {
  return useQuery({
    queryKey: ["rentabilidade", "analise", investidores, filtros, inicio ?? "todos"],
    queryFn: () =>
      api.get<AnaliseRentabilidade | null>(`/rentabilidade/analise${query({ investidores, ...filtros, inicio })}`),
    enabled: ativo,
    placeholderData: (anterior) => anterior,
  });
}

const AJUDA_RISCO = {
  volatilidade:
    "Quanto os retornos mensais (TWR) oscilam: desvio-padrão amostral dos meses do período × √12. Quanto maior, mais a carteira sobe e desce. Precisa de pelo menos 2 meses.",
  sharpe:
    "Retorno acima do CDI por unidade de risco: média ÷ desvio-padrão do excesso mensal (TWR do mês − CDI do mês) × √12. Acima de 1 é considerado bom; negativo indica que o CDI rendeu mais. Usa só meses com CDI carregado.",
  drawdown:
    "Maior queda acumulada da carteira (pela cota da TWR) de um pico até o vale seguinte, no período. Mostra o pior momento que você teria atravessado.",
  atual: "Distância da cota atual até o maior valor já atingido no período (zero = no topo).",
};

export function CardsRisco({ risco }: { risco: RiscoPeriodo }) {
  const poucos = risco.meses < 12;
  return (
    <div className="cards cards-compactos">
      <div className="card">
        <span>Volatilidade a.a. <AjudaIndicador titulo="Volatilidade" texto={AJUDA_RISCO.volatilidade} /></span>
        <strong>{percentual(risco.volatilidade_aa)}</strong>
        <small className="sutil">{quantidadeMeses(risco.meses)}{poucos ? " · amostra curta" : ""}</small>
      </div>
      <div className="card">
        <span>Índice de Sharpe <AjudaIndicador titulo="Índice de Sharpe" texto={AJUDA_RISCO.sharpe} /></span>
        <strong className={classeSinal(risco.sharpe)}>{risco.sharpe === null ? "—" : numero(risco.sharpe, 2)}</strong>
        <small className="sutil">contra o CDI · {quantidadeMeses(risco.meses_sharpe)} com CDI</small>
      </div>
      <div className="card">
        <span>Drawdown máximo <AjudaIndicador titulo="Drawdown máximo" texto={AJUDA_RISCO.drawdown} /></span>
        <strong className={classeSinal(risco.drawdown_maximo)}>{percentual(risco.drawdown_maximo)}</strong>
        <small className="sutil">
          {risco.drawdown_pico && risco.drawdown_vale && risco.drawdown_maximo
            ? `pico ${mesAno(risco.drawdown_pico)} → vale ${mesAno(risco.drawdown_vale)}`
            : "sem queda no período"}
        </small>
      </div>
      <div className="card">
        <span>Queda desde o topo <AjudaIndicador titulo="Queda desde o topo" texto={AJUDA_RISCO.atual} /></span>
        <strong className={classeSinal(risco.drawdown_atual)}>{percentual(risco.drawdown_atual)}</strong>
        <small className="sutil">em relação ao maior valor do período</small>
      </div>
    </div>
  );
}

export function ContaDoDinheiro({ analise }: { analise: AnaliseRentabilidade }) {
  const c = analise.conta;
  const linhas: [string, string, number][] = [
    ["", `Patrimônio em ${data(c.fim)}`, c.patrimonio_final],
    ["−", `Patrimônio em ${data(c.inicio)}`, c.patrimonio_inicial],
    ["+", "Vendas", c.vendas],
    ["+", "Amortizações e devoluções de capital", c.amortizacoes],
    ["+", "Proventos recebidos", c.proventos],
    ["+", "Aluguel (BTC)", c.aluguel],
    ["−", "Compras", c.compras],
  ];
  if (Math.abs(c.transferencias) >= 0.005) linhas.splice(6, 0, ["+", "Transferências (saldo)", c.transferencias]);
  return (
    <table className="tabela compacta conta-dinheiro">
      <caption className="visualmente-oculto">Conta do dinheiro no período</caption>
      <tbody>
        {linhas
          .filter(([sinal, , valor]) => !sinal || Math.abs(valor) >= 0.005)
          .map(([sinal, rotulo, valor]) => (
            <tr key={rotulo}>
              <th scope="row">
                <span className="conta-sinal" aria-hidden="true">{sinal}</span> {rotulo}
              </th>
              <td className="num">{moeda(valor)}</td>
            </tr>
          ))}
        <tr className="conta-total">
          <th scope="row">
            <span className="conta-sinal" aria-hidden="true">=</span> Resultado em reais
          </th>
          <td className={`num ${classeSinal(c.resultado)}`}>
            <strong>{moeda(c.resultado)}</strong>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function PainelEntender({ analise }: { analise: AnaliseRentabilidade }) {
  const c = analise.conta;
  return (
    <div className="entender">
      <div className="entender-medidas">
        <div>
          <h4>Retorno simples</h4>
          <strong className={classeSinal(c.retorno_simples)}>{percentual(c.retorno_simples)}</strong>
          <p className="sutil">
            Quanto você ganhou ({moeda(c.resultado)}) sobre o capital aplicado ({moeda(c.capital_aplicado)}: patrimônio inicial +
            aportes líquidos). No Resumo, também é possível dividir o mesmo resultado pelo capital investido atual.
            A primeira base considera os fluxos de dinheiro; a segunda considera o investimento atual. Aportes grandes e recentes
            “amassam” esse número.
          </p>
          <p className="sutil">
            Exemplo: resultado de R$ 2.000 sobre R$ 10.000 aportados corresponde a 20%; sobre R$ 11.000 investidos,
            corresponde a 18,18%. O lucro é o mesmo: muda apenas a base usada para compará-lo.
          </p>
        </div>
        <div>
          <h4>TWR</h4>
          <strong className={classeSinal(analise.twr)}>{percentual(analise.twr)}</strong>
          {analise.twr_aa !== null && <small className="sutil"> · {percentual(analise.twr_aa)} a.a.</small>}
          <p className="sutil">
            Funciona como a cota de um fundo: encadeia o retorno de cada mês e ignora quando e quanto você aportou. É a medida para
            comparar com CDI ({percentual(analise.cdi)}) e Ibovespa ({percentual(analise.ibov)}).
          </p>
        </div>
        <div>
          <h4>TIR</h4>
          <strong className={classeSinal(analise.tir_aa)}>{percentual(analise.tir_aa)} a.a.</strong>
          <p className="sutil">
            Considera cada entrada e saída de dinheiro, com valor e data. É anual e pode distorcer em períodos menores que um ano.
          </p>
        </div>
      </div>

      <h4>A conta do dinheiro</h4>
      <ContaDoDinheiro analise={analise} />

      <h4>O que mais pesou</h4>
      <ul className="entender-explicacao">
        {analise.explicacao.map((linha) => (
          <li key={linha}>{linha}</li>
        ))}
      </ul>
      <p className="sutil">
        Texto gerado por regras fixas a partir dos números da sua carteira, sem envio de dados para fora da aplicação. Pela conta
        do dinheiro, bonificações com custo atribuído não contam como aporte; por isso o resultado pode diferir levemente da soma
        do resultado mensal. Não é recomendação de investimento.
      </p>
    </div>
  );
}

export function ModalEntender({
  titulo,
  investidores,
  filtros,
  inicio,
  aoFechar,
}: {
  titulo: string;
  investidores: string | undefined;
  filtros: FiltrosAnalise;
  inicio?: string;
  aoFechar: () => void;
}) {
  const { data: analise, isLoading, error } = useAnalise(investidores, filtros, inicio);
  return (
    <Modal titulo={titulo} aoFechar={aoFechar} largo>
      {isLoading && <p>Calculando…</p>}
      {error && <div className="erro">{(error as Error).message}</div>}
      {analise === null && <p>Sem meses com dados no período.</p>}
      {analise && (
        <>
          <PainelEntender analise={analise} />
          <h4>Risco no período</h4>
          <CardsRisco risco={analise.risco} />
        </>
      )}
    </Modal>
  );
}
