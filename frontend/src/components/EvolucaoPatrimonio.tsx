import { useState } from "react";
import { classeSinal, moeda, moedaCompacta, percentual } from "../formato";
import type { MesRentabilidade } from "../tipos";
import { intervaloPeriodo, PERIODOS, type Periodo } from "../periodos";
import { AjudaIndicador } from "./AjudaIndicador";
import { useAnalise, type FiltrosAnalise } from "./EntenderRentabilidade";
import { GraficoBarrasEmpilhadas, GraficoLinhas } from "./Graficos";

/** Patrimônio mês a mês (ou ano a ano) em barras: valor investido + ganho de capital, com o resumo do período ao lado. */
export function EvolucaoPatrimonio({
  meses,
  investidores,
  filtros,
  periodo,
  aoMudarPeriodo,
}: {
  meses: MesRentabilidade[];
  investidores: string | undefined;
  filtros: FiltrosAnalise;
  periodo: Periodo;
  aoMudarPeriodo: (periodo: Periodo) => void;
}) {
  const [visualizacao, setVisualizacao] = useState<"barras" | "linhas">("barras");
  const { inicio } = intervaloPeriodo(periodo);
  const recorte = inicio ? meses.filter((mes) => mes.data >= `${inicio.slice(0, 7)}-01`) : meses;
  const { data: analise } = useAnalise(investidores, filtros, inicio, recorte.length > 0);
  const barras = recorte;
  const rotuloPeriodo = periodo === "ano"
    ? "no ano"
    : periodo === "tudo"
      ? "desde o início"
      : `em ${PERIODOS.find((p) => p.id === periodo)?.rotulo ?? ""}`;
  const c = analise?.conta;
  const vendas = c ? c.vendas + c.amortizacoes : 0;

  return (
    <div className="painel">
      <div className="titulo-linha">
        <h3>
          Evolução do patrimônio{" "}
          <AjudaIndicador
            titulo="Evolução do patrimônio"
            texto="Mostra o patrimônio e o valor investido no fim do mês (ou do ano). Nas barras, a parte superior representa o ganho ou a perda de capital; em linhas, cada valor tem sua própria série. Sem cotação histórica, o mês usa o custo."
          />
        </h3>
        <div className="acoes">
          <div className="abas sem-borda evolucao-periodo" role="group" aria-label="Período">
            {PERIODOS.map((opcao) => (
              <button
                key={opcao.id}
                type="button"
                className={opcao.id === periodo ? "aba ativa" : "aba"}
                aria-pressed={opcao.id === periodo}
                onClick={() => aoMudarPeriodo(opcao.id)}
              >
                {opcao.rotulo}
              </button>
            ))}
          </div>
          <div className="evolucao-grafico-toggle" role="group" aria-label="Tipo de gráfico">
            <button
              type="button"
              className={visualizacao === "barras" ? "ativo" : ""}
              aria-pressed={visualizacao === "barras"}
              onClick={() => setVisualizacao("barras")}
            >
              Barras
            </button>
            <button
              type="button"
              className={visualizacao === "linhas" ? "ativo" : ""}
              aria-pressed={visualizacao === "linhas"}
              onClick={() => setVisualizacao("linhas")}
            >
              Linhas
            </button>
          </div>
        </div>
      </div>
      <div className="evolucao-patrimonio">
        {c && (
          <dl className="evolucao-resumo">
            <div>
              <dt>Patrimônio no início</dt>
              <dd>{moeda(c.patrimonio_inicial)}</dd>
            </div>
            <div>
              <dt>Compras {rotuloPeriodo}</dt>
              <dd>{moeda(c.compras)}</dd>
            </div>
            <div>
              <dt>
                Vendas {rotuloPeriodo}{" "}
                <AjudaIndicador
                  titulo="Vendas no período"
                  texto={`Vendas e direitos de subscrição: ${moeda(c.vendas)}. Amortizações e devoluções de capital: ${moeda(c.amortizacoes)}. Total: ${moeda(vendas)}.`}
                />
              </dt>
              <dd>{moeda(vendas)}</dd>
            </div>
            <div>
              <dt>Proventos e aluguel</dt>
              <dd>{moeda(c.proventos + c.aluguel)}</dd>
            </div>
            <div>
              <dt>
                Valorização {rotuloPeriodo}{" "}
                <AjudaIndicador
                  titulo="Valorização no período"
                  texto={`Resultado em reais (${moeda(c.resultado)}) menos proventos e aluguel (${moeda(c.proventos + c.aluguel)}): quanto os ativos ganharam ou perderam de preço, inclusive nas vendas.`}
                />
              </dt>
              <dd className={classeSinal(c.valorizacao)}>{moeda(c.valorizacao)}</dd>
            </div>
            <div>
              <dt>Patrimônio atual</dt>
              <dd>{moeda(c.patrimonio_final)}</dd>
            </div>
            <div>
              <dt>
                Crescimento do patrimônio{" "}
                <AjudaIndicador
                  titulo="Crescimento do patrimônio"
                  texto="Patrimônio atual ÷ patrimônio no início − 1. Inclui o efeito dos aportes; para o desempenho dos investimentos, veja a TWR."
                />
              </dt>
              <dd className={classeSinal(c.crescimento_patrimonio)}>{percentual(c.crescimento_patrimonio)}</dd>
            </div>
          </dl>
        )}
        {visualizacao === "barras" ? (
          <GraficoBarrasEmpilhadas
            titulo="Evolução do patrimônio"
            datas={barras.map((m) => m.data)}
            investido={barras.map((m) => m.investido)}
            mercado={barras.map((m) => m.mercado)}
            formatar={moedaCompacta}
            rotuloData={undefined}
          />
        ) : (
          <GraficoLinhas
            titulo="Evolução do patrimônio"
            datas={barras.map((m) => m.data)}
            series={[
              { nome: "Valor investido", cor: "var(--primaria)", valores: barras.map((m) => m.investido) },
              { nome: "Patrimônio", cor: "var(--cor-grafico-patrimonio)", valores: barras.map((m) => m.mercado) },
            ]}
            formatar={moedaCompacta}
          />
        )}
      </div>
    </div>
  );
}
