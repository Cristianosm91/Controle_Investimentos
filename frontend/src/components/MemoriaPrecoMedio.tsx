import { Fragment, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, query } from "../api";
import { useDominio } from "../cadastros";
import { data, moeda, numero } from "../formato";
import { useInvestidor } from "../InvestidorContext";
import type { MemoriaPrecoMedio as TMemoria, PassoPrecoMedio } from "../tipos";
import { Modal } from "./Modal";

const ROTULO_EVENTO: Record<string, string> = {
  C: "Compra",
  V: "Venda",
  BONIFICACAO: "Bonificação",
  TRANSFERENCIA: "Transferência",
  AMORTIZACAO: "Amortização",
  R_CAP: "Restituição",
  VENDA_SUBSCRICAO: "Subscrição",
};

function OperacaoCelula({ passo, moedaAtivo, eventos }: { passo: PassoPrecoMedio; moedaAtivo: string; eventos: Record<string, string> }) {
  const preco = moeda(passo.preco, moedaAtivo);
  const cambio = moedaAtivo !== "BRL" && passo.cambio !== 1 ? ` · câmbio ${numero(passo.cambio, 4)}` : "";
  const rotulo = ROTULO_EVENTO[passo.evento] ?? eventos[passo.evento] ?? passo.evento;
  const classeTag = passo.evento === "C" ? "compra" : passo.evento === "V" ? "venda" : "neutro";

  let detalhe = "";
  if (passo.evento === "C" || passo.evento === "V") {
    detalhe = `${preco}${cambio}`;
  } else if (passo.evento === "BONIFICACAO") {
    detalhe = passo.preco ? `custo ${preco}/cota` : "";
  } else if (passo.evento === "TRANSFERENCIA") {
    detalhe = passo.quantidade >= 0 ? "entrada pelo custo" : "saída";
  } else if (passo.evento === "AMORTIZACAO") {
    detalhe = "devolve capital e reduz custo";
  } else if (passo.evento === "R_CAP") {
    detalhe = "reduz o custo";
  } else if (passo.evento === "VENDA_SUBSCRICAO") {
    detalhe = `${preco} (não altera posição)`;
  }

  return (
    <span className="memoria-pm-op">
      <span className={`memoria-pm-tag ${classeTag}`}>{rotulo}</span>
      {detalhe && <span className="memoria-pm-op-detalhe">{detalhe}</span>}
      {passo.daytrade && <span className="etiqueta">day trade</span>}
    </span>
  );
}

function ticksRedondos(minVal: number, maxVal: number, alvo = 4): number[] {
  const span = maxVal - minVal || 1;
  const passoBruto = span / Math.max(1, alvo - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(passoBruto)));
  const norm = passoBruto / mag;
  const passoNice = norm <= 1.5 ? 1 : norm <= 3 ? 2 : norm <= 7 ? 5 : 10;
  const passo = passoNice * mag;
  const inicio = Math.max(0, Math.floor(minVal / passo) * passo);
  const fim = Math.ceil(maxVal / passo) * passo;
  const ticks: number[] = [];
  for (let v = inicio; v <= fim + passo * 0.001 && ticks.length < 6; v += passo) {
    ticks.push(Number(v.toFixed(6)));
  }
  return ticks;
}

function mesAno(iso: string): string {
  const [, m, y] = iso.slice(0, 10).split("-").length === 3 ? [null, iso.slice(5, 7), iso.slice(0, 4)] : [null, "", ""];
  return m && y ? `${m}/${y}` : iso;
}

function GraficoEvolucaoPM({
  passos,
  moedaAtivo,
  eventos,
}: {
  passos: PassoPrecoMedio[];
  moedaAtivo: string;
  eventos: Record<string, string>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(600);
  const [ativoIdx, setAtivoIdx] = useState<number | null>(null);
  const [cursorX, setCursorX] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const atualizar = () => {
      const w = el.clientWidth;
      if (w > 0) setLargura(w);
    };
    atualizar();
    const obs = new ResizeObserver(atualizar);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const pontos = passos.filter(
    (p): p is PassoPrecoMedio & { preco_medio_depois: number } => p.preco_medio_depois !== null && p.preco_medio_depois > 0,
  );
  if (pontos.length < 2) return null;

  const compras = pontos
    .map((p, idx) => (p.evento === "C" && p.preco > 0 ? { idx, preco: p.preco } : null))
    .filter((c): c is { idx: number; preco: number } => c !== null);

  const valores = [...pontos.map((p) => p.preco_medio_depois), ...compras.map((c) => c.preco)];
  const ticks = ticksRedondos(Math.min(...valores), Math.max(...valores), 4);
  const min = ticks[0];
  const max = ticks[ticks.length - 1];
  const span = max - min || 1;

  const H = 152;
  const padL = 64;
  const padR = 16;
  const padT = 12;
  const padB = 24;
  const innerW = Math.max(80, largura - padL - padR);
  const innerH = H - padT - padB;

  const x = (i: number) => padL + (i / (pontos.length - 1)) * innerW;
  const y = (v: number) => padT + innerH - ((v - min) / span) * innerH;

  const pathD = pontos.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.preco_medio_depois).toFixed(1)}`).join(" ");
  const areaD = `${pathD} L${x(pontos.length - 1).toFixed(1)},${(padT + innerH).toFixed(1)} L${x(0).toFixed(1)},${(padT + innerH).toFixed(1)} Z`;
  const pmInicial = pontos[0].preco_medio_depois;
  const pmFinal = pontos[pontos.length - 1].preco_medio_depois;

  const maxLabelsX = largura < 420 ? 2 : largura < 580 ? 3 : 5;
  const indicesX: number[] = [];
  if (pontos.length <= maxLabelsX) {
    for (let i = 0; i < pontos.length; i++) indicesX.push(i);
  } else {
    for (let k = 0; k < maxLabelsX; k++) {
      indicesX.push(Math.round((k / (maxLabelsX - 1)) * (pontos.length - 1)));
    }
  }

  const selecionarPorClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = clientX - rect.left;
    const clamped = Math.max(padL, Math.min(padL + innerW, relX));
    const idx = Math.round(((clamped - padL) / innerW) * (pontos.length - 1));
    setAtivoIdx(idx);
    setCursorX(x(idx));
  };

  const aoTeclar = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const prox = ativoIdx === null ? 0 : Math.min(pontos.length - 1, ativoIdx + 1);
      setAtivoIdx(prox);
      setCursorX(x(prox));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const ant = ativoIdx === null ? pontos.length - 1 : Math.max(0, ativoIdx - 1);
      setAtivoIdx(ant);
      setCursorX(x(ant));
    } else if (e.key === "Escape") {
      setAtivoIdx(null);
      setCursorX(null);
    }
  };

  const ativo = ativoIdx !== null ? pontos[ativoIdx] : null;
  const ativoCompra = ativo && ativo.evento === "C" && ativo.preco > 0 ? ativo.preco : null;
  const tooltipEsquerda = cursorX !== null && cursorX > largura * 0.62;

  return (
    <div className="memoria-pm-grafico-bloco">
      <div className="memoria-pm-grafico-topo">
        <div className="memoria-pm-legenda">
          <span className="memoria-pm-legenda-item">
            <span className="memoria-pm-legenda-linha" aria-hidden="true" />
            Preço médio
          </span>
          {compras.length > 0 && (
            <span className="memoria-pm-legenda-item">
              <span className="memoria-pm-legenda-ponto" aria-hidden="true" />
              Preço pago na compra
            </span>
          )}
        </div>
        <div className="memoria-pm-grafico-valores sutil">
          <span>Inicial: <strong>{moeda(pmInicial)}</strong></span>
          <span>Final: <strong>{moeda(pmFinal)}</strong></span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="memoria-pm-grafico-area"
        tabIndex={0}
        role="img"
        aria-label={`Evolução do preço médio de ${moeda(pmInicial)} para ${moeda(pmFinal)} em ${pontos.length} operações`}
        onMouseMove={(e) => selecionarPorClientX(e.clientX)}
        onMouseLeave={() => {
          setAtivoIdx(null);
          setCursorX(null);
        }}
        onTouchStart={(e) => {
          if (e.touches[0]) selecionarPorClientX(e.touches[0].clientX);
        }}
        onKeyDown={aoTeclar}
        onBlur={() => {
          setAtivoIdx(null);
          setCursorX(null);
        }}
      >
        <svg width={largura} height={H} viewBox={`0 0 ${largura} ${H}`} className="memoria-pm-grafico">
          <defs>
            <linearGradient id="pmAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primaria)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--primaria)" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {ticks.map((val, i) => {
            const yy = y(val);
            return (
              <g key={i}>
                <line x1={padL} y1={yy} x2={padL + innerW} y2={yy} stroke="var(--borda)" strokeWidth="1" strokeDasharray="3 3" />
                <text x={padL - 8} y={yy + 4} textAnchor="end" fontSize="11" fill="var(--sutil)" className="memoria-pm-eixo-y">
                  {moeda(val)}
                </text>
              </g>
            );
          })}
          {indicesX.map((idx) => (
            <text
              key={idx}
              x={x(idx)}
              y={H - 6}
              textAnchor={idx === 0 ? "start" : idx === pontos.length - 1 ? "end" : "middle"}
              fontSize="11"
              fill="var(--sutil)"
              className="memoria-pm-eixo-y"
            >
              {mesAno(pontos[idx].data)}
            </text>
          ))}
          <path d={areaD} fill="url(#pmAreaGrad)" />
          <path d={pathD} fill="none" stroke="var(--primaria)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
          {compras.map((c) => (
            <circle
              key={c.idx}
              cx={x(c.idx)}
              cy={y(c.preco)}
              r={ativoIdx === c.idx ? 5.5 : 3.5}
              fill="var(--chart-secondary)"
              stroke="var(--painel)"
              strokeWidth="1.5"
            />
          ))}
          {ativoIdx !== null && cursorX !== null && ativo && (
            <>
              <line x1={cursorX} y1={padT} x2={cursorX} y2={padT + innerH} stroke="var(--sutil)" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={cursorX} cy={y(ativo.preco_medio_depois)} r="5.5" fill="var(--primaria)" stroke="var(--painel)" strokeWidth="2" />
            </>
          )}
        </svg>

        {ativo && cursorX !== null && (
          <div
            className="memoria-pm-tooltip"
            style={{
              left: tooltipEsquerda ? undefined : Math.min(largura - 180, cursorX + 12),
              right: tooltipEsquerda ? Math.max(8, largura - cursorX + 12) : undefined,
            }}
          >
            <div className="memoria-pm-tooltip-titulo">
              <strong>{data(ativo.data)}</strong>
              <span>{ROTULO_EVENTO[ativo.evento] ?? eventos[ativo.evento] ?? ativo.evento}</span>
            </div>
            <div className="memoria-pm-tooltip-linha">
              <span>Preço pago:</span>
              <strong>{ativoCompra !== null ? moeda(ativoCompra, moedaAtivo) : ativo.preco ? moeda(ativo.preco, moedaAtivo) : "—"}</strong>
            </div>
            <div className="memoria-pm-tooltip-linha">
              <span>Cotas op.:</span>
              <strong>{ativo.quantidade ? numero(Math.abs(ativo.quantidade), 8) : "—"}</strong>
            </div>
            <div className="memoria-pm-tooltip-linha">
              <span>PM após:</span>
              <strong>{moeda(ativo.preco_medio_depois)}</strong>
            </div>
            <div className="memoria-pm-tooltip-linha">
              <span>Cotas após:</span>
              <strong>{numero(ativo.quantidade_depois, 8)}</strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function exportarCsv(ticker: string, passos: PassoPrecoMedio[], variosInvestidores: boolean, temVenda: boolean, nomes: Map<number, string>, eventos: Record<string, string>) {
  const cabecalho = [
    "Data",
    ...(variosInvestidores ? ["Investidor"] : []),
    "Operação",
    "Preço",
    "Cotas",
    "Custo",
    "Cotas após",
    "Custo após",
    "PM após",
    ...(temVenda ? ["Lucro realizado"] : []),
  ];

  const escapar = (v: string | number | null) => {
    const s = String(v ?? "");
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const linhas = passos.map((p) => [
    data(p.data),
    ...(variosInvestidores ? [nomes.get(p.investidor_id) ?? p.investidor_id] : []),
    ROTULO_EVENTO[p.evento] ?? eventos[p.evento] ?? p.evento,
    p.preco,
    p.quantidade,
    p.custo,
    p.quantidade_depois,
    p.custo_depois,
    p.preco_medio_depois,
    ...(temVenda ? [p.lucro_realizado] : []),
  ]);

  const csv = [cabecalho, ...linhas].map((l) => l.map(escapar).join(";")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `preco-medio-${ticker}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** "Preço médio de {TICKER}": a posição depois de cada operação, pelo mesmo cálculo do Portfólio. */
export function MemoriaPrecoMedio({
  ativoId,
  ticker,
  investidorId,
  aoFechar,
}: {
  ativoId: number;
  ticker: string;
  investidorId?: number | null;
  aoFechar: () => void;
}) {
  const { filtro, investidores } = useInvestidor();
  const { data: dominio } = useDominio();
  const { data: memoria, isLoading, error } = useQuery({
    queryKey: ["posicoes", "preco-medio", ativoId, filtro, investidorId ?? null],
    queryFn: () =>
      api.get<TMemoria>(
        `/posicoes/${ativoId}/preco-medio${query({ investidores: filtro, investidor_id: investidorId ?? undefined })}`,
      ),
  });
  const nomes = new Map(investidores.map((i) => [i.id, i.nome]));
  const variosInvestidores = (memoria?.investidores ?? 0) > 1;
  const passos = memoria?.passos ?? [];
  const temVenda = passos.some((p) => p.evento === "V" || p.lucro_realizado !== 0);
  const totalColunas = 7 + (variosInvestidores ? 1 : 0) + (temVenda ? 1 : 0);

  return (
    <Modal titulo={`Preço médio de ${ticker}`} aoFechar={aoFechar} largo>
      {isLoading && <p>Carregando…</p>}
      {error && <div className="erro">{(error as Error).message}</div>}
      {memoria && (
        <>
          <div className="memoria-pm-formula" aria-label="Fórmula do preço médio">
            <div className="memoria-pm-bloco">
              <span className="memoria-pm-bloco-rotulo">Custo total</span>
              <strong className="memoria-pm-bloco-valor">{moeda(memoria.custo)}</strong>
            </div>
            <span className="memoria-pm-operador" aria-hidden="true">÷</span>
            <div className="memoria-pm-bloco">
              <span className="memoria-pm-bloco-rotulo">Cotas</span>
              <strong className="memoria-pm-bloco-valor">{numero(memoria.quantidade, 8)}</strong>
            </div>
            <span className="memoria-pm-operador" aria-hidden="true">=</span>
            <div className="memoria-pm-bloco resultado">
              <span className="memoria-pm-bloco-rotulo">Preço médio</span>
              <strong className="memoria-pm-bloco-valor">
                {memoria.preco_medio === null ? "Posição encerrada" : moeda(memoria.preco_medio)}
              </strong>
            </div>
          </div>

          <details className="memoria-pm-explicacao">
            <summary>Como o preço médio é calculado</summary>
            <p className="sutil">
              O preço médio é o custo total dividido pela quantidade. Compras e eventos mudam o custo ou a quantidade; a venda tira
              cotas pelo preço médio do dia e não muda o preço médio. Valores em reais, convertidos pelo câmbio de cada operação.
              {variosInvestidores && " Com vários investidores, cada venda sai pelo preço médio do próprio investidor e a linha mostra o total."}
            </p>
          </details>

          <GraficoEvolucaoPM passos={passos} moedaAtivo={memoria.moeda} eventos={dominio?.eventos_operacao ?? {}} />

          <div className="tabela-container memoria-pm" role="region" aria-label={`Passo a passo do preço médio de ${ticker}`} tabIndex={0}>
            <table className="tabela compacta memoria-pm-tabela">
              <thead>
                <tr>
                  <th scope="col" rowSpan={2}>Data</th>
                  {variosInvestidores && <th scope="col" rowSpan={2}>Investidor</th>}
                  <th scope="col" rowSpan={2}>Operação</th>
                  <th scope="col" rowSpan={2} className="num">Cotas</th>
                  <th scope="col" rowSpan={2} className="num">Custo</th>
                  <th scope="colgroup" colSpan={3} className="memoria-pm-grupo">Posição após a operação</th>
                  {temVenda && <th scope="col" rowSpan={2} className="num">Lucro realizado</th>}
                </tr>
                <tr>
                  <th scope="col" className="num">Cotas</th>
                  <th scope="col" className="num">Custo</th>
                  <th scope="col" className="num">PM</th>
                </tr>
              </thead>
              <tbody>
                {passos.map((p, idx) => {
                  const ano = p.data.slice(0, 4);
                  const anoAnterior = idx > 0 ? passos[idx - 1].data.slice(0, 4) : null;
                  const mostrarAno = ano !== anoAnterior;
                  const ultimaLinha = idx === passos.length - 1;
                  const ehVenda = p.evento === "V";

                  return (
                    <Fragment key={p.operacao_id}>
                      {mostrarAno && (
                        <tr className="memoria-pm-ano">
                          <td colSpan={totalColunas}>{ano}</td>
                        </tr>
                      )}
                      <tr className={ultimaLinha ? "memoria-pm-atual" : undefined}>
                        <td>{data(p.data)}</td>
                        {variosInvestidores && <td>{nomes.get(p.investidor_id) ?? p.investidor_id}</td>}
                        <td>
                          <OperacaoCelula passo={p} moedaAtivo={memoria.moeda} eventos={dominio?.eventos_operacao ?? {}} />
                        </td>
                        <td className="num">
                          {p.quantidade ? `${ehVenda && p.quantidade < 0 ? "−" : ""}${numero(Math.abs(p.quantidade), 8)}` : "—"}
                        </td>
                        <td className="num">
                          {Math.abs(p.custo) >= 0.005 ? `${ehVenda && p.custo < 0 ? "−" : ""}${moeda(Math.abs(p.custo))}` : "—"}
                        </td>
                        <td className="num">{numero(p.quantidade_depois, 8)}</td>
                        <td className="num">{moeda(p.custo_depois)}</td>
                        <td className="num">{moeda(p.preco_medio_depois)}</td>
                        {temVenda && (
                          <td className={`num ${p.lucro_realizado > 0 ? "positivo" : p.lucro_realizado < 0 ? "negativo" : ""}`}>
                            {p.lucro_realizado ? moeda(p.lucro_realizado) : "—"}
                          </td>
                        )}
                      </tr>
                    </Fragment>
                  );
                })}
                {!passos.length && (
                  <tr>
                    <td colSpan={totalColunas}>Nenhuma operação registrada para os investidores selecionados.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="memoria-pm-rodape">
            <p className="sutil">
              Calculado com os lançamentos registrados na aplicação. Confira com as notas de corretagem antes de usar para IR. Não é
              recomendação de investimento.
            </p>
            <button
              type="button"
              className="secundario"
              onClick={() => exportarCsv(ticker, passos, variosInvestidores, temVenda, nomes, dominio?.eventos_operacao ?? {})}
              disabled={!passos.length}
            >
              Exportar CSV
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
