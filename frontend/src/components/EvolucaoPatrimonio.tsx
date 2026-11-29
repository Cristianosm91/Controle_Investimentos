import { useState } from "react";
import { classeSinal, moeda, moedaCompacta, percentual } from "../formato";
import type { MesRentabilidade } from "../tipos";
import { AjudaIndicador } from "./AjudaIndicador";
import { useAnalise, type FiltrosAnalise } from "./EntenderRentabilidade";
import { GraficoBarrasEmpilhadas, GraficoLinhas } from "./Graficos";

const PERIODOS = [
  { id: 6, rotulo: "6 meses" },
  { id: 12, rotulo: "12 meses" },
  { id: 24, rotulo: "2 anos" },
  { id: 36, rotulo: "3 anos" },
  { id: 60, rotulo: "5 anos" },
  { id: 0, rotulo: "Desde o início" },
] as const;

const ano = (iso: string) => iso.slice(0, 4);

/** Patrimônio mês a mês (ou ano a ano) em barras: valor investido + ganho de capital, com o resumo do período ao lado. */
export function EvolucaoPatrimonio({
  meses,
  investidores,
  filtros,
}: {
  meses: MesRentabilidade[];
  investidores: string | undefined;
  filtros: FiltrosAnalise;
}) {
  const [periodo, setPeriodo] = useState<number>(12);
  const [anual, setAnual] = useState(false);
  const [visualizacao, setVisualizacao] = useState<"barras" | "linhas">("barras");
  const recorte = periodo && meses.length > periodo ? meses.slice(-periodo) : meses;
  const inicio = recorte.length ? `${recorte[0].data.slice(0, 7)}-01` : undefined;
  const { data: analise } = useAnalise(investidores, filtros, periodo ? inicio : undefined, recorte.length > 0);
  // No modo anual, cada barra é o último mês disponível de cada ano.
  const barras = anual ? recorte.filter((m, i) => i === recorte.length - 1 || ano(recorte[i + 1].data) !== ano(m.data)) : recorte;
  const rotuloPeriodo = periodo ? `em ${PERIODOS.find((p) => p.id === periodo)?.rotulo ?? ""}` : "desde o início";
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
          <label>
            Visualização
            <select value={visualizacao} onChange={(e) => setVisualizacao(e.target.value as "barras" | "linhas")}>
              <option value="barras">Barras</option>
              <option value="linhas">Linhas</option>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={anual} onChange={(e) => setAnual(e.target.checked)} />
            Anual
          </label>
          <div className="abas sem-borda" role="group" aria-label="Período da evolução do patrimônio">
            {PERIODOS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={p.id === periodo ? "aba ativa" : "aba"}
                aria-pressed={p.id === periodo}
                onClick={() => setPeriodo(p.id)}
              >
                {p.rotulo}
              </button>
            ))}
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
            rotuloData={anual ? ano : undefined}
          />
        ) : (
          <GraficoLinhas
            titulo="Evolução do patrimônio"
            datas={barras.map((m) => m.data)}
            series={[
              { nome: "Valor investido", cor: "var(--primaria)", valores: barras.map((m) => m.investido) },
              { nome: "Patrimônio", cor: "var(--positivo)", valores: barras.map((m) => m.mercado) },
            ]}
            formatar={moedaCompacta}
          />
        )}
      </div>
    </div>
  );
}
