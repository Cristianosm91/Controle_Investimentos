import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, query } from "../api";
import { AjudaIndicador } from "../components/AjudaIndicador";
import { CabecalhoAjuda } from "../components/AjudaTabela";
import { AtualizarSaldos } from "../components/rendaFixa/AtualizarSaldos";
import { ConferirPosicao } from "../components/rendaFixa/ConferirPosicao";
import { NovaAplicacao, type AbaAplicacao } from "../components/rendaFixa/NovaAplicacao";
import { PendenciasRendaFixa } from "../components/rendaFixa/PendenciasRendaFixa";
import { ResgateRendaFixa, type AlvoRendaFixa } from "../components/rendaFixa/ResgateRendaFixa";
import { classeSinal, data, moeda, numero, percentual } from "../formato";
import { useInvestidor } from "../InvestidorContext";
import type { AgendaProventos, ItemRendaFixa, RendaFixa as TRendaFixa } from "../tipos";

type Janela =
  | { tipo: "aplicacao"; aba?: AbaAplicacao; ativo?: number; investidor?: number }
  | { tipo: "resgate"; alvo: AlvoRendaFixa; inicial?: { data?: string; preco?: number | null } }
  | { tipo: "conferir"; alvo: AlvoRendaFixa }
  | { tipo: "saldos" };

function Vencimento({ item }: { item: ItemRendaFixa }) {
  if (!item.data_vencimento) return <span className="sutil">—</span>;
  const dias = item.dias_para_vencer ?? 0;
  const classe = dias < 0 ? "negativo" : dias <= 30 ? "etiqueta alerta-media" : "sutil";
  return (
    <>
      {data(item.data_vencimento)}
      <div className={classe}>{dias < 0 ? `venceu há ${-dias} dia(s)` : `em ${numero(dias, 0)} dia(s)`}</div>
    </>
  );
}

export function RendaFixa() {
  const { filtro, investidores } = useInvestidor();
  const { data: r, isLoading, error } = useQuery({
    queryKey: ["renda-fixa", filtro],
    queryFn: () => api.get<TRendaFixa>(`/renda-fixa${query({ investidores: filtro })}`),
  });
  const agenda = useQuery({
    queryKey: ["agenda-proventos", filtro],
    queryFn: () => api.get<AgendaProventos>(`/proventos/agenda${query({ investidores: filtro })}`),
  });
  const nome = (id: number) => investidores.find((i) => i.id === id)?.nome ?? id;
  const [janela, setJanela] = useState<Janela | null>(null);
  const fechar = () => setJanela(null);
  const alvo = (i: ItemRendaFixa): AlvoRendaFixa => ({
    investidor_id: i.investidor_id, ativo_id: i.ativo_id, ticker: i.ticker, tesouro_tipo: i.tesouro_tipo,
  });
  const itens = r?.itens ?? [];
  const proximos = itens
    .filter((i) => i.dias_para_vencer !== null && i.dias_para_vencer >= 0)
    .sort((a, b) => (a.dias_para_vencer ?? 0) - (b.dias_para_vencer ?? 0))
    .slice(0, 6);
  const rendimento = r ? r.bruto - r.custo : 0;
  const hoje = new Date().toLocaleDateString("sv-SE");
  const eventosRegistrados = [
    ...(agenda.data?.a_receber ?? []).map((item) => ({
      chave: `provento-${item.id}`,
      data: item.data_pagamento,
      ticker: item.ticker,
      investidor: nome(item.investidor_id),
      descricao: `Provento registrado · ${item.evento}`,
      valor: item.liquido,
    })),
    ...itens
      .filter((item) => item.data_vencimento && item.data_vencimento >= hoje)
      .map((item) => ({
        chave: `vencimento-${item.investidor_id}-${item.ativo_id}`,
        data: item.data_vencimento!,
        ticker: item.ticker,
        investidor: nome(item.investidor_id),
        descricao: "Vencimento cadastrado",
        valor: null,
      })),
  ].sort((a, b) => a.data.localeCompare(b.data) || a.ticker.localeCompare(b.ticker)).slice(0, 20);

  return (
    <section>
      <div className="titulo-linha">
        <h1>Renda fixa</h1>
        <span className="sutil">Valor líquido de IR regressivo e IOF, por aplicação · estimativa</span>
        <div className="acoes empurra">
          <button type="button" onClick={() => setJanela({ tipo: "aplicacao" })}>
            Nova aplicação
          </button>
          <button type="button" className="secundario" onClick={() => setJanela({ tipo: "saldos" })}>
            Atualizar saldos
          </button>
        </div>
      </div>
      {error && <div className="erro">{(error as Error).message}</div>}
      {isLoading && <p>Carregando…</p>}
      <PendenciasRendaFixa
        filtro={filtro}
        nomeInvestidor={nome}
        aoResgatar={(p) =>
          setJanela({
            tipo: "resgate",
            alvo: {
              investidor_id: p.investidor_id, ativo_id: p.ativo_id, ticker: p.ticker,
              tesouro_tipo: itens.find((i) => i.ativo_id === p.ativo_id)?.tesouro_tipo,
            },
            inicial: { data: p.data, preco: p.preco_sugerido },
          })
        }
      />
      {agenda.error && <div className="erro">{(agenda.error as Error).message}</div>}
      <div className="painel">
        <h2>Eventos futuros cadastrados</h2>
        <p className="sutil">
          Exibe pagamentos futuros registrados e datas de vencimento cadastradas. Não projeta valores para vencimentos;
          quando não há valor registrado, ele permanece em branco.
        </p>
        {eventosRegistrados.length > 0 ? (
          <div className="tabela-container">
            <table className="tabela compacta">
              <thead>
                <tr>
                  <th scope="col">Data</th>
                  <th scope="col">Evento</th>
                  <th scope="col">Ativo</th>
                  <th scope="col">Investidor</th>
                  <th scope="col" className="num">Valor registrado</th>
                </tr>
              </thead>
              <tbody>
                {eventosRegistrados.map((evento) => (
                  <tr key={evento.chave}>
                    <td>{data(evento.data)}</td>
                    <td>{evento.descricao}</td>
                    <td>{evento.ticker}</td>
                    <td>{evento.investidor}</td>
                    <td className="num">{evento.valor === null ? "Não cadastrado" : moeda(evento.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="aviso">
            {agenda.isLoading ? "Carregando eventos…" : "Nenhum pagamento futuro ou vencimento cadastrado para os filtros atuais."}
          </p>
        )}
        {eventosRegistrados.some((evento) => evento.descricao.startsWith("Provento")) && (
          <p className="sutil">Valores de proventos conforme os lançamentos futuros cadastrados; não são previsões de pagamentos.</p>
        )}
      </div>
      {r && itens.length === 0 && (
        <div className="aviso">
          Nenhuma posição em renda fixa. Use <strong>Nova aplicação</strong> para cadastrar Tesouro Direto (com o preço oficial),
          CDB, LCI, LCA, poupança ou previdência em um só passo. Extratos de Movimentação da B3 também trazem o Tesouro.
        </div>
      )}

      {r && itens.length > 0 && (
        <>
          <div className="cards">
            <div className="card">
              <span>Aplicado <AjudaIndicador titulo="Aplicado em renda fixa" texto="Soma dos custos das aplicações de renda fixa consideradas." /></span>
              <strong>{moeda(r.custo)}</strong>
            </div>
            <div className="card">
              <span>Valor bruto <AjudaIndicador titulo="Valor bruto" texto="Soma dos valores brutos das aplicações. O rendimento mostrado abaixo é o valor bruto menos o custo aplicado." /></span>
              <strong>{moeda(r.bruto)}</strong>
              <small className={classeSinal(rendimento)}>Rendimento {moeda(rendimento)}</small>
            </div>
            <div className="card">
              <span>IR + IOF se resgatar hoje <AjudaIndicador titulo="IR e IOF estimados" texto="Soma do IR e IOF estimados por aplicação para resgate na data atual. É uma estimativa." /></span>
              <strong>{moeda(r.impostos)}</strong>
            </div>
            <div className="card">
              <span>Valor líquido hoje <AjudaIndicador titulo="Valor líquido hoje" texto="Valor bruto das aplicações menos os impostos estimados para resgate hoje. O percentual compara o líquido com o bruto." /></span>
              <strong>{moeda(r.liquido)}</strong>
              <small className="sutil">{percentual(r.bruto ? r.liquido / r.bruto : null)} do bruto</small>
            </div>
            {r.liquido_vencimento !== null && (
              <div className="card">
                <span>Líquido projetado nos vencimentos <AjudaIndicador titulo="Líquido projetado nos vencimentos" texto="Soma das projeções líquidas dos títulos com rendimento automático e data de vencimento; não é valor garantido." /></span>
                <strong>{moeda(r.liquido_vencimento)}</strong>
                <small className="sutil">títulos com rendimento automático e vencimento</small>
              </div>
            )}
          </div>

          {proximos.length > 0 && (
            <div className="painel">
              <h3>Próximos vencimentos</h3>
              <div className="linha-tempo">
                {proximos.map((i) => (
                  <div key={`${i.investidor_id}-${i.ativo_id}`} className="linha-tempo-item">
                    <strong>{data(i.data_vencimento)}</strong>
                    <span>{i.ticker}</span>
                    <small className="sutil">
                      {i.liquido_vencimento !== null ? `≈ ${moeda(i.liquido_vencimento)} líquido` : moeda(i.liquido)}
                    </small>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="tabela-container">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Ativo</th>
                  <th>Investidor</th>
                  <th>Rendimento</th>
                  <th>Vencimento</th>
                  <th className="num">Aplicado</th>
                  <th className="num">Bruto</th>
                  <th className="num"><CabecalhoAjuda titulo="IOF" texto="IOF estimado e descontado do valor bruto conforme o prazo da aplicação." /></th>
                  <th className="num"><CabecalhoAjuda titulo="IR" texto="Imposto de Renda estimado e descontado do valor bruto conforme o prazo e o tipo de aplicação." /></th>
                  <th className="num"><CabecalhoAjuda titulo="Líquido hoje" texto="Valor líquido estimado na data atual, após os tributos aplicáveis." /></th>
                  <th className="num"><CabecalhoAjuda titulo="Líquido no vencimento" texto="Estimativa do valor líquido na data de vencimento cadastrada. Não é um valor garantido." /></th>
                  <th scope="col">
                    <span className="visualmente-oculto">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {itens.map((i) => (
                  <tr key={`${i.investidor_id}-${i.ativo_id}`}>
                    <td>
                      <strong>{i.ticker}</strong>
                      <div className="sutil">{i.nome ?? i.classe}</div>
                      <div className="sutil">
                        {numero(i.quantidade, i.tesouro_tipo ? 2 : 8)} {i.tesouro_tipo ? "título(s)" : "cota(s)"}
                        {i.preco_unitario !== null && i.preco_unitario !== undefined && (
                          <> · {i.tesouro_tipo ? "PU" : "cota"} {numero(i.preco_unitario, i.tesouro_tipo ? 2 : 6)}</>
                        )}
                      </div>
                    </td>
                    <td>{nome(i.investidor_id)}</td>
                    <td>
                      {i.descricao}
                      {i.isento_ir && <span className="etiqueta">isento de IR</span>}
                      {i.liquidez_diaria && <span className="etiqueta">liquidez diária</span>}
                    </td>
                    <td>
                      <Vencimento item={i} />
                    </td>
                    <td className="num">{moeda(i.custo)}</td>
                    <td className="num">
                      {moeda(i.bruto)}
                      {(i.juros_recebidos ?? 0) > 0 && (
                        <div className="sutil">+ {moeda(i.juros_recebidos!)} juros</div>
                      )}
                      {(() => {
                        const totalComJuros = i.bruto + (i.juros_recebidos ?? 0);
                        return (
                          <div className={classeSinal(totalComJuros - i.custo)}>
                            {percentual(i.custo ? totalComJuros / i.custo - 1 : null)}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="num">{moeda(i.iof)}</td>
                    <td className="num">
                      {moeda(i.ir)}
                      {i.aliquota_ir !== null && <div className="sutil">{percentual(i.aliquota_ir)}</div>}
                    </td>
                    <td className="num">
                      <strong>{moeda(i.liquido)}</strong>
                    </td>
                    <td className="num">{moeda(i.liquido_vencimento)}</td>
                    <td className="acoes-linha">
                      <button
                        type="button"
                        className="link"
                        onClick={() => setJanela({ tipo: "aplicacao", aba: "existente", ativo: i.ativo_id, investidor: i.investidor_id })}
                      >
                        Aplicar
                      </button>
                      <button type="button" className="link" onClick={() => setJanela({ tipo: "resgate", alvo: alvo(i) })}>
                        Resgatar
                      </button>
                      <button type="button" className="link" onClick={() => setJanela({ tipo: "conferir", alvo: alvo(i) })}>
                        Conferir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="sutil">
        Tesouro Direto: quantidade em títulos (frações de 0,01) avaliada pelo PU oficial de venda publicado pelo Tesouro Transparente
        (atualizado nos dias úteis em Atualizações); a taxa de custódia da B3 não é descontada. IR regressivo sobre o rendimento de cada
        aplicação: 22,5% até 180 dias, 20% até 360, 17,5% até 720 e 15% acima. IOF regressivo nos primeiros 29 dias. Resgates consomem
        as aplicações mais antigas. Antes de confirmar um resgate você confere e pode editar quantidade, preço, IR e IOF; em Conferir
        dá para corrigir as quantidades se divergirem do extrato. A projeção no vencimento repete o último índice publicado (CDI,
        IPCA…) e vale para títulos com rendimento automático e para o Tesouro Prefixado (R$ 1.000 por título).
      </p>

      {janela?.tipo === "aplicacao" && (
        <NovaAplicacao aoFechar={fechar} abaInicial={janela.aba} ativoInicial={janela.ativo} investidorInicial={janela.investidor} />
      )}
      {janela?.tipo === "resgate" && <ResgateRendaFixa alvo={janela.alvo} inicial={janela.inicial} aoFechar={fechar} />}
      {janela?.tipo === "conferir" && <ConferirPosicao alvo={janela.alvo} aoFechar={fechar} />}
      {janela?.tipo === "saldos" && <AtualizarSaldos aoFechar={fechar} />}
    </section>
  );
}
