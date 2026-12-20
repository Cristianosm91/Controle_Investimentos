import { SeletorPesquisavel } from "../components/SeletorPesquisavel";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, query } from "../api";
import { invalidarDerivados, useAtivosDisponiveis } from "../cadastros";
import { GraficoBarras, GraficoLinhas } from "../components/Graficos";
import { AjudaIndicador } from "../components/AjudaIndicador";
import { CardsRisco, PainelEntender, useAnalise } from "../components/EntenderRentabilidade";
import { FiltroMultisselecao } from "../components/FiltroMultisselecao";
import { classeSinal, mesAno, MESES, moeda, moedaCompacta, percentual, quantidadeMeses } from "../formato";
import { filtrarAtivos, opcoesAtivos, opcoesClasses, OPCOES_MERCADO, valorFiltro } from "../filtrosAtivos";
import { useInvestidor } from "../InvestidorContext";
import { intervaloPeriodo, PERIODOS, type Periodo } from "../periodos";
import { BENCHMARKS, CORES_BENCHMARK, NOMES_BENCHMARK } from "../referencias";
import type { Benchmark, MesRentabilidade, Tarefa } from "../tipos";

const CARGA_HISTORICA = ["cotahist_historico", "historico_complementar"];

const METRICAS_GRAFICO = [
  { id: "twr", rotulo: "TWR acumulado" },
  { id: "retorno_simples", rotulo: "Retorno simples" },
  { id: "tir_am", rotulo: "TIR a.a." },
] as const;
const METRICAS_MENSAIS = [
  { id: "twr", rotulo: "TWR" },
  { id: "retorno_simples", rotulo: "Retorno simples" },
  { id: "tir_am", rotulo: "TIR mensal equivalente" },
] as const;
type MetricaRentabilidade = (typeof METRICAS_GRAFICO)[number]["id"];

const ROTULOS_METRICA: Record<MetricaRentabilidade, string> = {
  twr: "TWR",
  retorno_simples: "Retorno simples",
  tir_am: "TIR mensal equivalente",
};

/** Acumula variações mensais (para o ano do mapa de calor). */
const compor = (vs: (number | null)[]) =>
  vs.some((v) => v !== null) ? vs.reduce<number>((acc, v) => acc * (1 + (v ?? 0)), 1) - 1 : null;

function MapaDeCalor({ meses, metrica }: { meses: MesRentabilidade[]; metrica: MetricaRentabilidade }) {
  const anos = useMemo(() => {
    const mapa = new Map<number, (MesRentabilidade | null)[]>();
    for (const m of meses) {
      const [a, mm] = m.data.split("-").map(Number);
      if (!mapa.has(a)) mapa.set(a, Array(12).fill(null));
      mapa.get(a)![mm - 1] = m;
    }
    return [...mapa].sort((a, b) => b[0] - a[0]);
  }, [meses]);

  const cor = (v: number | null) => {
    if (v === null) return undefined;
    const intensidade = Math.min(1, Math.abs(v) / 0.08);
    return `color-mix(in srgb, var(${v >= 0 ? "--heatmap-positive" : "--heatmap-negative"}) calc(8% + ${intensidade * 100}% * var(--heatmap-strength)), var(--heatmap-background))`;
  };

  return (
    <div className="tabela-container">
      <table className="tabela calor">
        <thead>
          <tr>
            <th>Ano</th>
            {MESES.map((m) => (
              <th key={m} className="num">
                {m}
              </th>
            ))}
            <th className="num">Ano</th>
            <th className="num">CDI</th>
            <th className="num">IBOV</th>
          </tr>
        </thead>
        <tbody>
          {anos.map(([ano, lista]) => {
            const retornoAno = compor(lista.map((m) => m?.[metrica] ?? null));
            return (
              <tr key={ano}>
                <td>
                  <strong>{ano}</strong>
                </td>
                {lista.map((m, i) => (
                  <td key={i} className="num" style={{ background: cor(m?.[metrica] ?? null) }}>
                    {m ? percentual(m[metrica]) : ""}
                  </td>
                ))}
                <td className="num" style={{ background: cor(retornoAno) }}>
                  <strong>{percentual(retornoAno)}</strong>
                </td>
                <td className="num sutil">{percentual(compor(lista.map((m) => m?.cdi ?? null)))}</td>
                <td className="num sutil">{percentual(compor(lista.map((m) => m?.ibov ?? null)))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function acumularRetornos(valores: (number | null)[]): (number | null)[] {
  let acumulado = 1;
  let iniciou = false;
  return valores.map((valor) => {
    if (valor !== null) {
      acumulado *= 1 + valor;
      iniciou = true;
    }
    return iniciou ? acumulado - 1 : null;
  });
}

function anualizarAcumulados(valores: (number | null)[], datas: string[]): (number | null)[] {
  let primeiroIndice: number | null = null;
  return valores.map((valor, indice) => {
    if (valor === null) return null;
    if (primeiroIndice === null) primeiroIndice = indice;
    const [anoInicio, mesInicio] = datas[primeiroIndice].split("-").map(Number);
    const [anoFim, mesFim] = datas[indice].split("-").map(Number);
    const meses = (anoFim - anoInicio) * 12 + mesFim - mesInicio + 1;
    return valor <= -1 ? null : (1 + valor) ** (12 / meses) - 1;
  });
}

function AvisoSemHistorico({ meses }: { meses: number }) {
  const cliente = useQueryClient();
  const { data: tarefas = [] } = useQuery({
    queryKey: ["atualizacoes"],
    queryFn: () => api.get<Tarefa[]>("/atualizacoes"),
    refetchInterval: (q) => (q.state.data?.some((t) => t.em_execucao) ? 3000 : 60_000),
  });
  const carregando = tarefas.some((t) => CARGA_HISTORICA.includes(t.nome) && t.em_execucao);
  const falha = tarefas.find((t) => CARGA_HISTORICA.includes(t.nome) && t.sucesso === false);
  const disparar = useMutation({
    mutationFn: () => api.post("/atualizacoes/carga-historica"),
    onSettled: () => cliente.invalidateQueries({ queryKey: ["atualizacoes"] }),
  });

  // Ao terminar a carga, recalcula a rentabilidade com os preços históricos.
  const estavaCarregando = useRef(false);
  useEffect(() => {
    if (estavaCarregando.current && !carregando) invalidarDerivados(cliente);
    estavaCarregando.current = carregando;
  }, [carregando, cliente]);

  return (
    <div className={carregando ? "aviso titulo-linha" : "aviso atencao titulo-linha"}>
      <span>
        {carregando ? (
          <>Carregando o histórico de cotações (B3, exterior e câmbio)… pode levar alguns minutos.</>
        ) : (
          <>
            {quantidadeMeses(meses)} do período sem cotação histórica: neles o valor de mercado é igual ao custo investido.
            {falha && <span className="negativo"> Última tentativa falhou: {falha.mensagem}</span>}
          </>
        )}
        {disparar.error && <span className="negativo"> {(disparar.error as Error).message}</span>}
      </span>
      <button disabled={carregando || disparar.isPending} onClick={() => disparar.mutate()}>
        {carregando ? "Carregando…" : "Carregar histórico de cotações"}
      </button>
    </div>
  );
}

export function Rentabilidade() {
  const { filtro } = useInvestidor();
  const { data: ativos = [] } = useAtivosDisponiveis(filtro);
  const [mercados, setMercados] = useState<string[] | null>(null);
  const [classes, setClasses] = useState<string[] | null>(null);
  const [ativoIds, setAtivoIds] = useState<string[] | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>("12m");
  const [referencias, setReferencias] = useState<Benchmark[]>(["cdi", "ibov"]);
  const [verReal, setVerReal] = useState(false);
  const [metricaGrafico, setMetricaGrafico] = useState<MetricaRentabilidade>("twr");
  const [metricaMensal, setMetricaMensal] = useState<MetricaRentabilidade>("twr");
  const { inicio } = intervaloPeriodo(periodo);
  const ativosPorMercado = useMemo(() => filtrarAtivos(ativos, mercados, null), [ativos, mercados]);
  const opcoesDeClasse = useMemo(() => opcoesClasses(ativosPorMercado), [ativosPorMercado]);
  const ativosFiltrados = useMemo(() => filtrarAtivos(ativos, mercados, classes), [ativos, mercados, classes]);
  const opcoesDeAtivo = useMemo(() => opcoesAtivos(ativosFiltrados), [ativosFiltrados]);
  const filtros = {
    mercados: valorFiltro(mercados),
    classes: valorFiltro(classes),
    ativo_ids: valorFiltro(ativoIds),
  };

  const todosQ = useQuery({
    queryKey: ["rentabilidade", filtro, filtros, "todos"],
    queryFn: () => api.get<MesRentabilidade[]>(`/rentabilidade/mensal${query({ investidores: filtro, ...filtros })}`),
  });
  const periodoQ = useQuery({
    queryKey: ["rentabilidade", filtro, filtros, inicio ?? "todos"],
    queryFn: () => api.get<MesRentabilidade[]>(`/rentabilidade/mensal${query({ investidores: filtro, ...filtros, inicio })}`),
    enabled: Boolean(inicio),
    placeholderData: (anterior) => anterior,
  });
  const analiseQ = useAnalise(filtro, filtros, inicio);
  const analise = analiseQ.data;

  const erroPeriodo = inicio ? periodoQ.error : todosQ.error;
  const carregandoPeriodo = inicio ? periodoQ.isLoading : todosQ.isLoading;
  const meses = (inicio ? periodoQ.data : todosQ.data) ?? [];
  const ultimo = meses[meses.length - 1];
  const datas = meses.map((m) => m.data);
  const soma = (f: (m: MesRentabilidade) => number) => meses.reduce((s, m) => s + f(m), 0);
  const alternar = (b: Benchmark) =>
    setReferencias((atual) => (atual.includes(b) ? atual.filter((x) => x !== b) : [...atual, b]));
  const tituloGrafico = metricaGrafico === "twr"
    ? "TWR acumulado × referências"
    : metricaGrafico === "retorno_simples"
      ? "Retorno simples acumulado × referências"
      : "TIR anualizada × referências";
  const tituloMensal = metricaMensal === "tir_am"
    ? "TIR mensal equivalente"
    : `${ROTULOS_METRICA[metricaMensal]} mensal`;
  const serieCarteira = metricaGrafico === "twr"
    ? meses.map((m) => m.twr_acumulado)
    : acumularRetornos(meses.map((m) => m[metricaGrafico]));
  const serieCarteiraComparada = metricaGrafico === "tir_am"
    ? anualizarAcumulados(serieCarteira, datas)
    : serieCarteira;
  const seriesReferencias = referencias.map((b) => {
    const valores = meses.map((m) => m[`${b}_acumulado`]);
    return {
      nome: metricaGrafico === "tir_am" ? `${NOMES_BENCHMARK[b]} a.a.` : NOMES_BENCHMARK[b],
      cor: CORES_BENCHMARK[b],
      valores: metricaGrafico === "tir_am" ? anualizarAcumulados(valores, datas) : valores,
      tracejada: true,
    };
  });

  return (
    <section>
      <div className="titulo-linha">
        <h1>Rentabilidade</h1>
        <div className="abas-controles">
          <div className="abas sem-borda">
            {PERIODOS.map((p) => (
              <button key={p.id} className={p.id === periodo ? "aba ativa" : "aba"} onClick={() => setPeriodo(p.id)}>
                {p.rotulo}
              </button>
            ))}
          </div>
          <div className="abas-filtros">
          <FiltroMultisselecao
            rotulo="Mercados"
            resumoTodos="Todos os mercados"
            resumoNenhum="Nenhum mercado"
            resumoMultiplos={(quantidade) => `${quantidade} mercados selecionados`}
            opcoes={OPCOES_MERCADO}
            selecionados={mercados}
            aoMudar={setMercados}
          />
          <FiltroMultisselecao
            rotulo="Classe de ativo"
            resumoTodos="Todas"
            resumoMultiplos={(quantidade) => `${quantidade} classes selecionadas`}
            selecaoVaziaExibeTodos
            opcoes={opcoesDeClasse}
            selecionados={classes}
            aoMudar={setClasses}
          />
          <FiltroMultisselecao
            rotulo="Ativos"
            resumoTodos="Todos os ativos"
            resumoNenhum="Nenhum ativo"
            resumoMultiplos={(quantidade) => `${quantidade} ativos selecionados`}
            opcoes={opcoesDeAtivo}
            selecionados={ativoIds}
            aoMudar={setAtivoIds}
          />
          </div>
        </div>
      </div>
      {erroPeriodo && <div className="erro">{(erroPeriodo as Error).message}</div>}
      {carregandoPeriodo && <p>Carregando…</p>}
      {meses.some((m) => m.sem_cotacao > 0) && (
        <AvisoSemHistorico meses={meses.filter((m) => m.sem_cotacao > 0).length} />
      )}

      {ultimo && (
        <>
          <div className="cards cards-compactos">
            <div className="card">
              <span>Retorno simples no período <AjudaIndicador titulo="Retorno simples no período" texto="Resultado em reais dividido pelo capital aplicado no período (patrimônio inicial mais aporte líquido). Diferentemente da TWR, inclui o efeito dos aportes e retiradas na base do cálculo." /></span>
              <strong className={classeSinal(analise?.conta.retorno_simples ?? null)}>{percentual(analise?.conta.retorno_simples ?? null)}</strong>
              <small className="sutil">resultado ÷ capital aplicado</small>
            </div>
            <div className="card">
              <span>TWR no período <AjudaIndicador titulo="TWR no período" texto="Retorno acumulado da carteira no período, composto a partir dos retornos mensais e separado dos fluxos de aportes e retiradas. CDI e IBOV são referências acumuladas." /></span>
              <strong className={classeSinal(ultimo.twr_acumulado)}>{percentual(ultimo.twr_acumulado)}</strong>
              <small className="sutil">
                CDI {percentual(ultimo.cdi_acumulado)} · IBOV {percentual(ultimo.ibov_acumulado)}
              </small>
            </div>
            <div className="card">
              <span>TIR a.a. no período <AjudaIndicador titulo="TIR anualizada no período" texto="Taxa interna de retorno anualizada a partir das datas e valores das movimentações, rendimentos e patrimônio final do período." /></span>
              <strong className={classeSinal(analise?.tir_aa ?? null)}>{percentual(analise?.tir_aa ?? null)}</strong>
              <small className="sutil">taxa interna de retorno anualizada</small>
            </div>
            <div className="card">
              <span>Retorno real no período <AjudaIndicador titulo="Retorno real no período" texto="TWR acumulada ajustada pela inflação medida pelo IPCA no período." /></span>
              <strong className={classeSinal(ultimo.real_acumulado)}>{percentual(ultimo.real_acumulado)}</strong>
              <small className="sutil">TWR descontada a inflação · IPCA {percentual(ultimo.ipca_acumulado)}</small>
            </div>
            <div className="card">
              <span>Patrimônio em {mesAno(ultimo.data)} <AjudaIndicador titulo="Patrimônio no último mês" texto="Valor de mercado da carteira no último mês exibido; o valor investido no mesmo mês aparece abaixo. Sem cotação histórica, usa-se o custo." /></span>
              <strong>{moeda(ultimo.mercado)}</strong>
              <small className="sutil">Investido {moeda(ultimo.investido)}</small>
            </div>
            <div className="card">
              <span>Resultado no período <AjudaIndicador titulo="Resultado no período" texto="Soma dos resultados mensais do período: valorização, proventos, aluguel e resultados de operações." /></span>
              <strong className={classeSinal(soma((m) => m.lucro))}>{moeda(soma((m) => m.lucro))}</strong>
              <small className="sutil">valorização + proventos + aluguel + trades</small>
            </div>
            <div className="card">
              <span>Fluxo líquido <AjudaIndicador titulo="Fluxo líquido" texto="Soma dos fluxos mensais: aportes menos retiradas no período. Os proventos e aluguéis do período são informados separadamente abaixo." /></span>
              <strong>{moeda(soma((m) => m.fluxo))}</strong>
              <small className="sutil">
                aportes − retiradas · proventos {moeda(soma((m) => m.proventos))} · aluguel {moeda(soma((m) => m.aluguel))}
              </small>
            </div>
          </div>

          {analise && (
            <>
              <h2 className="titulo-secao">Risco no período</h2>
              <CardsRisco risco={analise.risco} />
              <details className="painel entender-periodo">
                <summary className="expansivel-cabecalho">
                  <strong>Entender a rentabilidade do período</strong>{" "}
                  <span className="sutil expansivel-resumo">
                    retorno simples {percentual(analise.conta.retorno_simples)} · TWR {percentual(analise.twr)} · TIR{" "}
                    {percentual(analise.tir_aa)} a.a.
                  </span>
                </summary>
                <PainelEntender analise={analise} />
              </details>
            </>
          )}
          {analiseQ.error && <div className="erro">{(analiseQ.error as Error).message}</div>}

          <div className="painel" aria-labelledby="componentes-registrados">
            <h3 id="componentes-registrados">Componentes registrados no período</h3>
            <p className="sutil">
              Valores em reais conforme os lançamentos e a metodologia mensal existentes. Esta visão não atribui
              rentabilidade isolada ao câmbio e não altera as métricas TWR ou TIR.
            </p>
            <div className="tabela-container">
              <table className="tabela compacta">
                <thead>
                  <tr><th scope="col">Componente</th><th scope="col" className="num">Valor registrado</th></tr>
                </thead>
                <tbody>
                  <tr><th scope="row">Fluxo líquido (aportes − retiradas)</th><td className="num">{moeda(soma((m) => m.fluxo))}</td></tr>
                  <tr><th scope="row">Proventos líquidos</th><td className="num">{moeda(soma((m) => m.proventos))}</td></tr>
                  <tr><th scope="row">Aluguel líquido</th><td className="num">{moeda(soma((m) => m.aluguel))}</td></tr>
                  <tr><th scope="row">Resultado de operações</th><td className="num">{moeda(soma((m) => m.lucro_trades))}</td></tr>
                  <tr><th scope="row">Resultado de day trade</th><td className="num">{moeda(soma((m) => m.lucro_daytrade))}</td></tr>
                </tbody>
              </table>
            </div>
            <p className="sutil">
              O câmbio aplicado a cada operação ou provento em moeda estrangeira pode ser conferido em{" "}
              <Link to="/relatorios">Relatórios</Link>. O efeito cambial não é apresentado como uma parcela independente do retorno.
            </p>
          </div>

          <div className="painel">
            <div className="titulo-linha">
              <h3>{tituloGrafico} <AjudaIndicador titulo={tituloGrafico} texto={metricaGrafico === "tir_am"
                ? "Compara a TIR anualizada equivalente da carteira com as referências também anualizadas."
                : "Compara a rentabilidade acumulada da carteira com as referências selecionadas; a série real ajusta a TWR pelo IPCA."} /></h3>
              <div className="acoes">
                <label>
                  Indicador
                  <SeletorPesquisavel
                    aria-label="Indicador do gráfico de rentabilidade"
                    value={metricaGrafico}
                    onChange={(e) => {
                      const selecionada = METRICAS_GRAFICO.find((item) => item.id === e.target.value);
                      if (selecionada) setMetricaGrafico(selecionada.id);
                    }}
                  >
                    {METRICAS_GRAFICO.map((item) => (
                      <option key={item.id} value={item.id}>{item.rotulo}</option>
                    ))}
                  </SeletorPesquisavel>
                </label>
                {BENCHMARKS.map((b) => (
                  <label key={b} className="check">
                    <input type="checkbox" checked={referencias.includes(b)} onChange={() => alternar(b)} />
                    {NOMES_BENCHMARK[b]}
                  </label>
                ))}
                {metricaGrafico === "twr" && (
                  <label className="check">
                    <input type="checkbox" checked={verReal} onChange={(e) => setVerReal(e.target.checked)} />
                    Carteira real
                  </label>
                )}
              </div>
            </div>
            <GraficoLinhas
              titulo={tituloGrafico}
              datas={datas}
              zero
              formatar={(v) => percentual(v)}
              series={[
                {
                  nome: metricaGrafico === "tir_am" ? "TIR a.a." : metricaGrafico === "twr" ? "TWR" : "Retorno simples",
                  cor: "var(--primaria)",
                  valores: serieCarteiraComparada,
                },
                ...(verReal && metricaGrafico === "twr"
                  ? [{ nome: "Carteira real (− IPCA)", cor: "var(--chart-real)", valores: meses.map((m) => m.real_acumulado) }]
                  : []),
                ...seriesReferencias,
              ]}
            />
          </div>

          <div className="paineis">
            <div className="painel">
              <h3>Evolução patrimonial <AjudaIndicador titulo="Evolução patrimonial" texto="Compara o valor de mercado e o investido em cada mês. Sem cotação histórica, o cálculo pode usar o custo." /></h3>
              <GraficoLinhas
                titulo="Evolução patrimonial"
                datas={datas}
                formatar={moedaCompacta}
                series={[
                  { nome: "Mercado", cor: "var(--primaria)", valores: meses.map((m) => m.mercado) },
                  { nome: "Investido", cor: "var(--chart-invested)", valores: meses.map((m) => m.investido), tracejada: true },
                ]}
              />
            </div>
            <div className="painel">
              <h3>Resultado mensal <AjudaIndicador titulo="Resultado mensal" texto="Cada barra representa o resultado do mês, incluindo valorização, proventos, aluguel e trades." /></h3>
              <GraficoBarras datas={datas} valores={meses.map((m) => m.lucro)} formatar={moedaCompacta} titulo="Resultado mensal" rotuloValor="Resultado" />
            </div>
          </div>
        </>
      )}

      {todosQ.data && todosQ.data.length > 0 && (
        <div className="painel">
          <div className="titulo-linha">
            <h3>{tituloMensal} <AjudaIndicador titulo={tituloMensal} texto={metricaMensal === "tir_am"
              ? "Cada célula mostra a TIR anualizada do mês convertida à taxa mensal equivalente; o total anual compõe os meses."
              : "Cada célula mostra o retorno do mês; o total anual compõe os retornos mensais. CDI e IBOV mostram as referências anuais compostas."} /></h3>
            <label>
              Indicador mensal
              <SeletorPesquisavel
                aria-label="Indicador mensal de rentabilidade"
                value={metricaMensal}
                onChange={(e) => {
                  const selecionada = METRICAS_MENSAIS.find((item) => item.id === e.target.value);
                  if (selecionada) setMetricaMensal(selecionada.id);
                }}
              >
                {METRICAS_MENSAIS.map((item) => (
                  <option key={item.id} value={item.id}>{item.rotulo}</option>
                ))}
              </SeletorPesquisavel>
            </label>
          </div>
          <MapaDeCalor meses={todosQ.data} metrica={metricaMensal} />
          {todosQ.data.some((m) => m.sem_cotacao > 0) && (
            <p className="sutil">
              Meses com ativos sem cotação usam o custo como valor de mercado. Carregue o histórico em Configurações →
              Atualizações.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
