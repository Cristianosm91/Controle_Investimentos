import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, query } from "../api";
import { useAtivos } from "../cadastros";
import { GraficoBarras } from "../components/Graficos";
import { AjudaIndicador } from "../components/AjudaIndicador";
import { ModalEntender, useAnalise } from "../components/EntenderRentabilidade";
import { EvolucaoPatrimonio } from "../components/EvolucaoPatrimonio";
import { FiltroMultisselecao } from "../components/FiltroMultisselecao";
import { SeloCotacaoAntiga } from "../components/SeloCotacaoAntiga";
import { cotacaoDesatualizada } from "../cotacao";
import { valorFiltro } from "../filtrosAtivos";
import { classeSinal, data, moeda, moedaCompacta, percentual } from "../formato";
import { useInvestidor } from "../InvestidorContext";
import { BENCHMARKS, NOMES_BENCHMARK } from "../referencias";
import type { MesRentabilidade, Posicao, Resumo as TResumo } from "../tipos";

function Pct({ v }: { v: number | null | undefined }) {
  return <span className={classeSinal(v)}>{percentual(v)}</span>;
}

function idadeCotacaoDias(cotacao: string): number {
  const [ano, mes, dia] = cotacao.slice(0, 10).split("-").map(Number);
  const hoje = new Date();
  const hojeUtc = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return Math.trunc((hojeUtc - Date.UTC(ano, mes - 1, dia)) / 86_400_000);
}

type BaseRetorno = "aportado" | "investido";
const CHAVE_BASE_RETORNO = "investhub:resumo:base-retorno";

function lerBaseRetorno(): BaseRetorno {
  try {
    return localStorage.getItem(CHAVE_BASE_RETORNO) === "investido" ? "investido" : "aportado";
  } catch {
    return "aportado";
  }
}

export function Resumo() {
  const { filtro, investidores } = useInvestidor();
  const { data: ativos = [] } = useAtivos();
  const [classesSelecionadas, setClassesSelecionadas] = useState<string[] | null>(null);
  const [baseRetorno, setBaseRetorno] = useState<BaseRetorno>(lerBaseRetorno);
  const [entender, setEntender] = useState(false);
  const opcoesClasses = [...new Set(ativos.map((ativo) => ativo.classe))].sort()
    .map((classe) => ({ valor: classe, rotulo: classe }));
  const classes = valorFiltro(classesSelecionadas);
  const resumo = useQuery({
    queryKey: ["resumo", filtro, classes],
    queryFn: () => api.get<TResumo>(`/rentabilidade/resumo${query({ investidores: filtro, classes })}`),
  });
  const mensal = useQuery({
    queryKey: ["rentabilidade", filtro, classes, "todos"],
    queryFn: () => api.get<MesRentabilidade[]>(`/rentabilidade/mensal${query({ investidores: filtro, classes })}`),
  });
  const analise = useAnalise(filtro, { classes });
  const posicoes = useQuery({
    queryKey: ["posicoes", filtro, false],
    queryFn: () => api.get<Posicao[]>(`/posicoes${query({ investidores: filtro, agrupar: "ativo", somente_abertas: false })}`),
  });

  const r = resumo.data;
  const meses = mensal.data ?? [];
  const automaticos = new Set(ativos.filter((a) => a.cotacao_automatica).map((a) => a.id));
  const posicoesAbertas = (posicoes.data ?? []).filter(
    (p) => p.quantidade > 0 && (classesSelecionadas === null || classesSelecionadas.includes(p.classe)),
  );
  const cotacoesMonitoradas = posicoesAbertas.filter((p) => automaticos.has(p.ativo_id));
  const cotacoesAusentes = cotacoesMonitoradas.filter((p) => !p.cotacao_data);
  const cotacoesDefasadas = cotacoesMonitoradas.filter(
    (p) => p.cotacao_data && cotacaoDesatualizada(p.cotacao_data, p.classe),
  );
  const cotacaoMaisRecente = [...cotacoesMonitoradas]
    .filter((p) => p.cotacao_data)
    .sort((a, b) => (b.cotacao_data ?? "").localeCompare(a.cotacao_data ?? ""))[0];
  const idadeCotacaoMaisRecente = cotacaoMaisRecente?.cotacao_data
    ? idadeCotacaoDias(cotacaoMaisRecente.cotacao_data)
    : null;
  const textoIdadeCotacao =
    idadeCotacaoMaisRecente === null
      ? ""
      : idadeCotacaoMaisRecente === 0
        ? "hoje"
        : idadeCotacaoMaisRecente > 0
          ? `há ${idadeCotacaoMaisRecente} dia(s)`
          : `data futura (${Math.abs(idadeCotacaoMaisRecente)} dia(s))`;
  const primeiroAcessoSemInvestidor = posicoes.isSuccess && investidores.filter((i) => i.ativo).length === 0;
  const carteiraSemPosicoes =
    posicoes.isSuccess && investidores.some((i) => i.ativo) && (posicoes.data ?? []).length === 0;
  const abertas = posicoesAbertas.filter((p) => p.variacao_dia_pct !== null);
  const defasada = (p: Posicao) => automaticos.has(p.ativo_id) && cotacaoDesatualizada(p.cotacao_data, p.classe);
  const destaques = [...abertas].sort((a, b) => (b.variacao_dia_pct ?? 0) - (a.variacao_dia_pct ?? 0));
  const lucroTotal = r ? r.lucro_aberto + r.lucro_realizado + r.proventos_total + r.aluguel_total : 0;
  const conta = analise.data?.conta;
  const retornoSimples = conta
    ? baseRetorno === "aportado"
      ? conta.retorno_simples
      : r?.investido
        ? conta.resultado / r.investido
        : null
    : null;
  const desdeInicio = r?.janelas.find((j) => j.nome === "Desde o início");
  const mudarBase = (base: BaseRetorno) => {
    setBaseRetorno(base);
    try {
      localStorage.setItem(CHAVE_BASE_RETORNO, base);
    } catch {
      // Sem armazenamento local (modo privado): a escolha vale só nesta sessão.
    }
  };

  return (
    <section>
      <div className="titulo-linha">
        <h1>Resumo</h1>
        <div className="acoes">
          <FiltroMultisselecao
            rotulo="Classes"
            resumoTodos="Todas as classes"
            resumoNenhum="Nenhuma classe"
            resumoMultiplos={(quantidade) => `${quantidade} classes selecionadas`}
            opcoes={opcoesClasses}
            selecionados={classesSelecionadas}
            aoMudar={setClassesSelecionadas}
          />
          {r?.data_referencia && <span className="sutil">Cotações até {data(r.data_referencia)}</span>}
        </div>
      </div>
      {(resumo.error ?? mensal.error) && <div className="erro">{((resumo.error ?? mensal.error) as Error).message}</div>}
      {resumo.isLoading && <p>Carregando…</p>}

      {primeiroAcessoSemInvestidor && (
        <div className="painel">
          <h2>Comece por aqui</h2>
          <p>Cadastre um investidor e depois traga seu histórico para preencher a carteira.</p>
          <ol>
            <li><Link to="/configuracoes">Cadastrar investidor</Link></li>
            <li><Link to="/operacoes">Cadastrar operações ou importar um extrato</Link></li>
            <li><Link to="/portfolio">Conferir a carteira</Link></li>
          </ol>
        </div>
      )}
      {carteiraSemPosicoes && (
        <div className="painel">
          <h2>Carteira ainda sem posições</h2>
          <p>Para começar a acompanhar patrimônio e rentabilidade, registre operações ou importe um arquivo da B3.</p>
          <p><Link to="/operacoes">Ir para Operações e importações</Link></p>
        </div>
      )}

      {r && (
        <>
          <div className="cards">
            <div className="card">
              <span>Patrimônio <AjudaIndicador titulo="Patrimônio" texto="Valor de mercado da carteira no último mês da série. O investido abaixo corresponde ao capital calculado para os filtros selecionados." /></span>
              <strong>{moeda(r.patrimonio)}</strong>
              <small className="sutil">Investido {moeda(r.investido)}</small>
            </div>
            <div className="card">
              <span>Lucro aberto <AjudaIndicador titulo="Lucro aberto" texto={`Patrimônio menos o valor investido: ${moeda(r.patrimonio)} − ${moeda(r.investido)} = ${moeda(r.lucro_aberto)}. O percentual divide o lucro aberto pelo investido: ${moeda(r.lucro_aberto)} ÷ ${moeda(r.investido)} = ${percentual(r.investido ? r.lucro_aberto / r.investido : null)}.`} /></span>
              <strong className={classeSinal(r.lucro_aberto)}>{moeda(r.lucro_aberto)}</strong>
              <small className={classeSinal(r.lucro_aberto)}>{percentual(r.investido ? r.lucro_aberto / r.investido : null)}</small>
            </div>
            <div className="card">
              <span>Lucro total <AjudaIndicador titulo="Lucro total" texto={`Lucro aberto ${moeda(r.lucro_aberto)} + realizado nas operações ${moeda(r.lucro_realizado)} + proventos ${moeda(r.proventos_total)} + aluguel BTC ${moeda(r.aluguel_total)} = ${moeda(lucroTotal)}.`} /></span>
              <strong className={classeSinal(lucroTotal)}>{moeda(lucroTotal)}</strong>
              <small className="sutil">aberto + realizado + proventos + aluguel BTC</small>
            </div>
            <div className="card">
              <span>
                Retorno simples{" "}
                <AjudaIndicador
                  titulo="Retorno simples"
                  texto={
                    conta
                      ? `Pelo fluxo de caixa desde o início: patrimônio ${moeda(conta.patrimonio_final)} + vendas e amortizações ${moeda(conta.vendas + conta.amortizacoes)} + proventos e aluguel ${moeda(conta.proventos + conta.aluguel)} − compras ${moeda(conta.compras)} = ${moeda(conta.resultado)}. Dividido pelo ${baseRetorno === "aportado" ? `valor aportado (dinheiro novo: ${moeda(conta.aporte_liquido)})` : `valor investido (${moeda(r.investido)})`}. Pode diferir do lucro total quando há bonificação com custo atribuído.`
                      : "Resultado em reais pelo fluxo de caixa, dividido pelo valor aportado ou pelo investido."
                  }
                />
              </span>
              <strong className={classeSinal(retornoSimples)}>{percentual(retornoSimples)}</strong>
              <small className="sutil">
                <label className="visualmente-oculto" htmlFor="base-retorno-simples">Base do retorno simples</label>
                <select
                  id="base-retorno-simples"
                  className="seletor-discreto"
                  value={baseRetorno}
                  onChange={(e) => mudarBase(e.target.value as BaseRetorno)}
                >
                  <option value="aportado">sobre o aportado</option>
                  <option value="investido">sobre o investido</option>
                </select>{" "}
                · {moeda(conta?.resultado)}
              </small>
            </div>
            <div className="card">
              <span>Aluguel BTC <AjudaIndicador titulo="Aluguel BTC" texto="Soma dos rendimentos líquidos de aluguel de ações registrados; já está incluída no lucro total." /></span>
              <strong className={classeSinal(r.aluguel_total)}>{moeda(r.aluguel_total)}</strong>
              <small className="sutil">resultado líquido já incluído no lucro total</small>
            </div>
            <div className="card">
              <span>Proventos (12 meses) <AjudaIndicador titulo="Proventos (12 meses)" texto={`Soma dos proventos líquidos nos últimos 365 dias. YoC = proventos 12 meses ÷ investido: ${moeda(r.proventos_12m)} ÷ ${moeda(r.investido)} = ${percentual(r.yoc_12m)}. O total abaixo considera o histórico.`} /></span>
              <strong>{moeda(r.proventos_12m)}</strong>
              <small className="sutil">YoC {percentual(r.yoc_12m)} · total {moeda(r.proventos_total)}</small>
            </div>
            <div className="card">
              <span>TWR desde o início <AjudaIndicador titulo="TWR desde o início" texto="Rentabilidade como a cota de um fundo: encadeia o retorno de cada mês e ignora o efeito de quando e quanto você aportou. É a medida para comparar com CDI e Ibovespa." /></span>
              <strong className={classeSinal(desdeInicio?.twr)}>{percentual(desdeInicio?.twr)}</strong>
              <small className="sutil">
                {analise.data?.twr_aa != null ? `${percentual(analise.data.twr_aa)} a.a. · ` : ""}CDI {percentual(desdeInicio?.cdi)}
              </small>
            </div>
            <div className="card">
              <span>TIR <AjudaIndicador titulo="TIR" texto="Taxa interna de retorno anualizada calculada a partir das datas e valores das movimentações, rendimentos e patrimônio atual. A taxa mensal equivalente aparece abaixo." /></span>
              <strong className={classeSinal(r.tir_aa)}>{percentual(r.tir_aa)} a.a.</strong>
              <small className="sutil">
                {percentual(r.tir_am)} a.m. ·{" "}
                <button type="button" className="link" onClick={() => setEntender(true)}>
                  Entender as rentabilidades
                </button>
              </small>
            </div>
          </div>
          {entender && (
            <ModalEntender
              titulo="Entender as rentabilidades (desde o início)"
              investidores={filtro}
              filtros={{ classes }}
              aoFechar={() => setEntender(false)}
            />
          )}

          {posicoes.isSuccess && posicoesAbertas.length > 0 && (
            <div className="painel" aria-labelledby="qualidade-cotacoes">
              <h2 id="qualidade-cotacoes">Qualidade das cotações</h2>
              <p className="sutil">
                Status baseado na origem e data disponíveis. A indicação de defasagem reutiliza a regra já usada no Portfólio;
                não representa uma validação de feriados nem uma garantia de atualização intradiária.
              </p>
              {cotacoesMonitoradas.length > 0 ? (
                <>
                  <dl className="lista-resumo">
                    <div><dt>Sem cotação registrada</dt><dd>{cotacoesAusentes.length}</dd></div>
                    <div><dt>Anterior ao limite atual</dt><dd>{cotacoesDefasadas.length}</dd></div>
                    <div>
                      <dt>Última data disponível</dt>
                      <dd>
                        {cotacaoMaisRecente?.cotacao_data
                          ? `${data(cotacaoMaisRecente.cotacao_data)} · ${cotacaoMaisRecente.cotacao_fonte ?? "fonte não informada"} · ${textoIdadeCotacao}`
                          : "—"}
                      </dd>
                    </div>
                  </dl>
                  <p className="sutil">
                    Ativos sem preço registrado ou com cotação defasada podem afetar a leitura do patrimônio e da rentabilidade.
                    Em meses sem cotação histórica, a série existente usa o custo. Confira os tickers no{" "}
                    <Link to="/portfolio">Portfólio</Link>.
                  </p>
                </>
              ) : (
                <p>Não há posições com cotação automática para monitorar.</p>
              )}
            </div>
          )}

          <div className="paineis">
            <div className="painel">
              <h3>Rentabilidade (TWR) × referências <AjudaIndicador titulo="Rentabilidade (TWR) e referências" texto="A TWR acumula os retornos da carteira no período, separando o efeito de aportes e retiradas. A coluna real desconta o IPCA; as demais mostram as referências correspondentes." /></h3>
              <div className="tabela-container">
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Período</th>
                      <th className="num">Carteira</th>
                      <th className="num" title="Rentabilidade da carteira descontada a inflação (IPCA)">
                        Real
                      </th>
                      {BENCHMARKS.map((b) => (
                        <th key={b} className="num">
                          {NOMES_BENCHMARK[b]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {r.janelas.map((j) => (
                      <tr key={j.nome}>
                        <td>
                          {j.nome}
                          <div className="sutil">desde {data(j.inicio)}</div>
                        </td>
                        <td className="num">
                          <strong>
                            <Pct v={j.twr} />
                          </strong>
                        </td>
                        <td className="num">
                          <Pct v={j.real} />
                        </td>
                        {BENCHMARKS.map((b) => (
                          <td key={b} className="num">
                            <Pct v={j[b]} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="sutil">
                <Link to="/dashboard">Ver rentabilidade detalhada →</Link>
              </p>
            </div>

            <div className="painel">
              <h3>Proventos dos últimos 12 meses <AjudaIndicador titulo="Proventos dos últimos 12 meses" texto="Cada barra mostra os proventos líquidos registrados no respectivo mês da série, para os filtros selecionados." /></h3>
              <GraficoBarras
                datas={r.proventos_mensais.map(([d]) => d)}
                valores={r.proventos_mensais.map(([, v]) => v)}
                formatar={moedaCompacta}
                cor="var(--primaria)"
                titulo="Proventos dos últimos 12 meses"
                rotuloValor="Proventos"
              />
            </div>
          </div>
        </>
      )}

      {meses.length > 0 && <EvolucaoPatrimonio meses={meses} investidores={filtro} filtros={{ classes }} />}

      {destaques.length > 0 && (
        <div className="paineis">
          {[
            { titulo: "Maiores altas do dia", lista: destaques.slice(0, 5) },
            { titulo: "Maiores baixas do dia", lista: destaques.slice(-5).reverse() },
          ].map(({ titulo, lista }) => (
            <div key={titulo} className="painel">
              <h3>{titulo} <AjudaIndicador titulo={titulo} texto="Posições abertas ordenadas pela variação percentual diária da cotação. A lista mostra até cinco ativos e seus respectivos preços, variações e resultados do dia." /></h3>
              <div className="tabela-container">
                <table className="tabela">
                  <tbody>
                    {lista.map((p) => (
                      <tr key={p.ativo_id}>
                        <td>
                          <strong>{p.ticker}</strong>
                        </td>
                        <td className="num">
                          {moeda(p.cotacao, p.moeda)}
                          {defasada(p) && p.cotacao_data && (
                            <div>
                              <SeloCotacaoAntiga dataCotacao={p.cotacao_data} />
                            </div>
                          )}
                        </td>
                        <td className="num">
                          <Pct v={p.variacao_dia_pct} />
                        </td>
                        <td className="num">
                          <span className={classeSinal(p.lucro_dia)}>{moeda(p.lucro_dia)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
