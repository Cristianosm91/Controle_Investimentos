import { SeletorPesquisavel } from "./SeletorPesquisavel";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, query } from "../api";
import { AjudaIndicador } from "./AjudaIndicador";
import { MESES, moeda } from "../formato";
import type { MatrizProventos as TMatriz } from "../tipos";

interface FiltrosProventos {
  mercados?: string;
  classes?: string;
  ativo_ids?: string;
}

function MatrizAgrupada({ titulo, matriz }: { titulo: string; matriz: TMatriz }) {
  return (
    <section className="painel">
      <h3>{titulo}</h3>
      {matriz.linhas.length === 0 ? (
        <div className="aviso">Nenhum provento para os filtros selecionados.</div>
      ) : (
        <div className="tabela-container">
          <table className="tabela matriz" aria-label={titulo}>
            <thead>
              <tr>
                <th scope="col">{matriz.titulo_linhas}</th>
                {MESES.map((nome) => <th key={nome} scope="col" className="num">{nome}</th>)}
                <th scope="col" className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {matriz.linhas.map((rotulo, i) => (
                <tr key={rotulo}>
                  <th scope="row"><strong>{rotulo}</strong></th>
                  {matriz.valores[i].map((valor, j) => (
                    <td key={j} className="num">{valor ? moeda(valor) : ""}</td>
                  ))}
                  <td className="num"><strong>{moeda(matriz.totais_linha[i])}</strong></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row"><strong>Total</strong></th>
                {matriz.totais_mes.map((valor, j) => (
                  <td key={j} className="num"><strong>{valor ? moeda(valor) : ""}</strong></td>
                ))}
                <td className="num"><strong>{moeda(matriz.total)}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}

export function MatrizProventos({
  filtro,
  filtros,
}: {
  filtro: string | undefined;
  filtros: FiltrosProventos;
}) {
  const [ano, setAno] = useState<string>("");
  const anos = useQuery({
    queryKey: ["proventos-matriz", filtro, filtros, ""],
    queryFn: () => api.get<TMatriz>(`/proventos/matriz${query({ investidores: filtro, ...filtros })}`),
  });
  const porClasse = useQuery({
    queryKey: ["proventos-matriz", filtro, filtros, "classe"],
    queryFn: () => api.get<TMatriz>(`/proventos/matriz${query({ investidores: filtro, agrupar: "classe", ...filtros })}`),
  });
  const porMercado = useQuery({
    queryKey: ["proventos-matriz", filtro, filtros, "mercado"],
    queryFn: () => api.get<TMatriz>(`/proventos/matriz${query({ investidores: filtro, agrupar: "mercado", ...filtros })}`),
  });
  const { data: m, isLoading, error } = useQuery({
    queryKey: ["proventos-matriz", filtro, filtros, ano],
    queryFn: () => api.get<TMatriz>(`/proventos/matriz${query({ investidores: filtro, ano, ...filtros })}`),
    placeholderData: (anterior) => anterior,
  });
  const meses = m?.linhas.length ?? 0;
  const media = m && m.totais_mes.some(Boolean) ? m.total / m.totais_mes.filter(Boolean).length : 0;

  return (
    <>
      <div className="acoes filtros">
        <label className="check">
          Visão
          <SeletorPesquisavel value={ano} onChange={(e) => setAno(e.target.value)}>
            <option value="">Ano × mês</option>
            {[...(anos.data?.linhas ?? [])].reverse().map((a) => (
              <option key={a} value={a}>
                {a}: ativo × mês
              </option>
            ))}
          </SeletorPesquisavel>
        </label>
        {m && (
          <span className="sutil">
            Total {moeda(m.total)} · média por mês com proventos {moeda(media)} · valores líquidos em R$
            <AjudaIndicador titulo="Matriz de proventos" texto="Valores líquidos de IR e taxas convertidos em reais, agrupados por mês e por ano ou ativo conforme a visão. A média divide o total pelo número de meses com valor diferente de zero." />
          </span>
        )}
      </div>
      {error && <div className="erro">{(error as Error).message}</div>}
      {isLoading && <p>Carregando…</p>}
      {m && meses === 0 && <div className="aviso">Nenhum provento no período.</div>}
      {m && meses > 0 && (
        <div className="tabela-container">
          <table className="tabela matriz" aria-label="Matriz mensal de proventos">
            <thead>
              <tr>
                <th>{m.titulo_linhas}</th>
                {MESES.map((nome) => (
                  <th key={nome} className="num">
                    {nome}
                  </th>
                ))}
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {m.linhas.map((rotulo, i) => (
                <tr key={rotulo}>
                  <td>
                    <strong>{rotulo}</strong>
                  </td>
                  {m.valores[i].map((v, j) => (
                    <td key={j} className="num">
                      {v ? moeda(v) : ""}
                    </td>
                  ))}
                  <td className="num">
                    <strong>{moeda(m.totais_linha[i])}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>
                  <strong>Total</strong>
                </td>
                {m.totais_mes.map((v, j) => (
                  <td key={j} className="num">
                    <strong>{v ? moeda(v) : ""}</strong>
                  </td>
                ))}
                <td className="num">
                  <strong>{moeda(m.total)}</strong>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {porClasse.error && <div className="erro">Não foi possível carregar proventos por classe: {(porClasse.error as Error).message}</div>}
      {porClasse.isLoading && <p>Carregando proventos por classe…</p>}
      {porClasse.data && <MatrizAgrupada titulo="Proventos por classe · todos os anos" matriz={porClasse.data} />}
      {porMercado.error && <div className="erro">Não foi possível carregar proventos por mercado: {(porMercado.error as Error).message}</div>}
      {porMercado.isLoading && <p>Carregando proventos por mercado…</p>}
      {porMercado.data && <MatrizAgrupada titulo="Proventos por mercado · todos os anos" matriz={porMercado.data} />}
    </>
  );
}
