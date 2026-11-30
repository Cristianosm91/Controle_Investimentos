import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api, query } from "../../api";
import { invalidarDerivados } from "../../cadastros";
import { classeSinal, data as fmtData, moeda, numero } from "../../formato";
import type { Operacao, Pagina } from "../../tipos";
import { Modal } from "../Modal";
import type { AlvoRendaFixa } from "./ResgateRendaFixa";

interface Edicao {
  quantidade: string;
  preco: string;
}

const ROTULO: Record<string, string> = { C: "Aplicação", V: "Resgate" };

/** Confere a posição com o extrato e corrige quantidade/preço de aplicações e resgates (ex.: frações do Tesouro). */
export function ConferirPosicao({ alvo, aoFechar }: { alvo: AlvoRendaFixa; aoFechar: () => void }) {
  const cliente = useQueryClient();
  const tesouro = !!alvo.tesouro_tipo;
  const { data, isLoading, error } = useQuery({
    queryKey: ["operacoes", "conferencia", alvo.investidor_id, alvo.ativo_id],
    queryFn: () =>
      api.get<Pagina<Operacao>>(
        `/operacoes${query({ investidores: alvo.investidor_id, ativo_ids: alvo.ativo_id, limite: 1000 })}`,
      ),
  });
  const operacoes = [...(data?.itens ?? [])].sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id);
  const [edicoes, setEdicoes] = useState<Record<number, Edicao>>({});
  const [extrato, setExtrato] = useState("");

  const atual = (o: Operacao): Edicao =>
    edicoes[o.id] ?? { quantidade: String(Math.abs(o.quantidade)), preco: String(o.preco) };
  const quantidadeComSinal = (o: Operacao) => {
    const q = Number(atual(o).quantidade || 0);
    if (o.evento === "C") return q;
    if (o.evento === "V") return -q;
    return o.quantidade;
  };
  const total = operacoes.reduce((s, o) => s + quantidadeComSinal(o), 0);
  const diferenca = extrato === "" ? null : Number(extrato) - total;
  const alteradas = operacoes.filter((o) => {
    const e = edicoes[o.id];
    return e && (Number(e.quantidade) !== Math.abs(o.quantidade) || Number(e.preco) !== o.preco);
  });

  const salvar = useMutation({
    mutationFn: () =>
      api.post<Operacao[]>("/renda-fixa/conferencia", {
        ajustes: alteradas.map((o) => ({
          operacao_id: o.id,
          quantidade: Number(atual(o).quantidade),
          preco: Number(atual(o).preco),
        })),
      }),
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: ["operacoes"] });
      invalidarDerivados(cliente);
      aoFechar();
    },
  });

  const editar = (o: Operacao, parcial: Partial<Edicao>) =>
    setEdicoes((e) => ({ ...e, [o.id]: { ...atual(o), ...parcial } }));

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    salvar.mutate();
  };

  return (
    <Modal titulo={`Conferir ${alvo.ticker}`} aoFechar={aoFechar} largo>
      <form className="formulario em-modal" onSubmit={enviar}>
        <p className="largura-total sutil">
          {tesouro
            ? "Compare a quantidade de títulos com o extrato da B3 ou da corretora (o Tesouro usa frações de 0,01). "
            : "Compare a quantidade de cotas com o extrato da instituição. "}
          Se algo divergir, corrija a quantidade ou o preço da aplicação/resgate; a mudança fica no histórico de alterações.
        </p>
        <label>
          <span>
            Quantidade no seu extrato <small className="sutil">opcional</small>
          </span>
          <input type="number" step="any" min="0" value={extrato} onChange={(e) => setExtrato(e.target.value)} />
        </label>
        <p className="largura-total" aria-live="polite">
          No sistema: <strong>{numero(total, 8)}</strong> {tesouro ? "título(s)" : "cota(s)"}
          {diferenca !== null && (
            <>
              {" "}
              · diferença para o extrato:{" "}
              <strong className={classeSinal(Math.abs(diferenca) < 1e-8 ? 0 : -1)}>
                {Math.abs(diferenca) < 1e-8 ? "nenhuma" : numero(diferenca, 8)}
              </strong>
            </>
          )}
        </p>
        {error && <div className="erro largura-total">{(error as Error).message}</div>}
        {isLoading && <p className="largura-total">Carregando…</p>}
        {operacoes.length > 0 && (
          <div className="tabela-container largura-total">
            <table className="tabela compacta">
              <thead>
                <tr>
                  <th scope="col">Data</th>
                  <th scope="col">Lançamento</th>
                  <th scope="col" className="num">Quantidade</th>
                  <th scope="col" className="num">{tesouro ? "PU (R$)" : "Cota"}</th>
                  <th scope="col" className="num">Valor</th>
                </tr>
              </thead>
              <tbody>
                {operacoes.map((o) => {
                  const editavel = o.evento === "C" || o.evento === "V";
                  const e = atual(o);
                  return (
                    <tr key={o.id}>
                      <td>{fmtData(o.data)}</td>
                      <td>
                        {ROTULO[o.evento] ?? o.evento}
                        {o.observacao && <div className="sutil">{o.observacao}</div>}
                      </td>
                      <td className="num">
                        {editavel ? (
                          <input
                            type="number"
                            step="any"
                            min="0.00000001"
                            required
                            aria-label={`Quantidade de ${ROTULO[o.evento]} em ${fmtData(o.data)}`}
                            value={e.quantidade}
                            onChange={(ev) => editar(o, { quantidade: ev.target.value })}
                          />
                        ) : (
                          numero(o.quantidade, 8)
                        )}
                      </td>
                      <td className="num">
                        {editavel ? (
                          <input
                            type="number"
                            step="any"
                            min="0"
                            required
                            aria-label={`Preço de ${ROTULO[o.evento]} em ${fmtData(o.data)}`}
                            value={e.preco}
                            onChange={(ev) => editar(o, { preco: ev.target.value })}
                          />
                        ) : (
                          numero(o.preco, 8)
                        )}
                      </td>
                      <td className="num">{moeda(Math.abs(Number(e.quantidade || 0) * Number(e.preco || 0)))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {salvar.error ? <div className="erro largura-total">{(salvar.error as Error).message}</div> : null}
        <div className="acoes largura-total">
          <button type="submit" disabled={salvar.isPending || alteradas.length === 0}>
            {salvar.isPending ? "Salvando…" : `Salvar correções${alteradas.length ? ` (${alteradas.length})` : ""}`}
          </button>
          <button type="button" className="secundario" onClick={aoFechar}>
            Fechar
          </button>
        </div>
      </form>
    </Modal>
  );
}
