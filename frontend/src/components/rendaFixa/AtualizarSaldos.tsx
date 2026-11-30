import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../../api";
import { invalidarDerivados } from "../../cadastros";
import { data as fmtData, moeda, numero } from "../../formato";
import type { SaldoRendaFixa } from "../../tipos";
import { CampoData } from "../CampoData";
import { Modal } from "../Modal";
import { hoje } from "./comum";

/** Atualiza de uma vez o saldo dos títulos sem preço oficial (poupança, previdência, CDB conferido pelo extrato). */
export function AtualizarSaldos({ aoFechar }: { aoFechar: () => void }) {
  const cliente = useQueryClient();
  const { data: saldos = [], isLoading, error } = useQuery({
    queryKey: ["renda-fixa-saldos"],
    queryFn: () => api.get<SaldoRendaFixa[]>("/renda-fixa/saldos"),
  });
  const [dia, setDia] = useState(hoje());
  const [novos, setNovos] = useState<Record<number, string>>({});
  const preenchidos = saldos.filter((s) => Number(novos[s.ativo_id]) > 0);

  const salvar = useMutation({
    mutationFn: () =>
      api.post<SaldoRendaFixa[]>("/renda-fixa/saldos", {
        data: dia,
        itens: preenchidos.map((s) => ({ ativo_id: s.ativo_id, saldo: Number(novos[s.ativo_id]) })),
      }),
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: ["ativos"] });
      invalidarDerivados(cliente);
      aoFechar();
    },
  });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    salvar.mutate();
  };

  return (
    <Modal titulo="Atualizar saldos da renda fixa" aoFechar={aoFechar} largo>
      <form className="formulario em-modal" onSubmit={enviar}>
        <p className="largura-total sutil">
          Informe o saldo bruto (antes de IR/IOF) de cada título conforme o extrato, somando todos os investidores. Deixe em branco o que
          não mudou. Nos títulos com rendimento automático o saldo corrige a cota e o rendimento continua a partir dela. Títulos do Tesouro
          usam o preço oficial e não aparecem aqui; para eles, use Conferir.
        </p>
        <label>
          Data dos saldos
          <CampoData required title="Data dos saldos" valor={dia} aoMudar={setDia} />
        </label>
        {error && <div className="erro largura-total">{(error as Error).message}</div>}
        {isLoading && <p className="largura-total">Carregando…</p>}
        {!isLoading && saldos.length === 0 && (
          <p className="aviso largura-total">Nenhum título com saldo manual ou rendimento automático em carteira.</p>
        )}
        {saldos.length > 0 && (
          <div className="tabela-container largura-total">
            <table className="tabela compacta">
              <thead>
                <tr>
                  <th scope="col">Título</th>
                  <th scope="col" className="num">Quantidade</th>
                  <th scope="col" className="num">Saldo atual</th>
                  <th scope="col">Última atualização</th>
                  <th scope="col" className="num">Novo saldo (R$)</th>
                </tr>
              </thead>
              <tbody>
                {saldos.map((s) => (
                  <tr key={s.ativo_id}>
                    <td>
                      <strong>{s.ticker}</strong>
                      <div className="sutil">{s.nome ? `${s.nome} · ${s.descricao}` : s.descricao}</div>
                    </td>
                    <td className="num">{numero(s.quantidade, 8)}</td>
                    <td className="num">
                      {moeda(s.saldo)}
                      {s.calculado && <div className="sutil">estimado pelo indexador</div>}
                    </td>
                    <td>{s.ultima_atualizacao ? fmtData(s.ultima_atualizacao) : <span className="sutil">nunca</span>}</td>
                    <td className="num">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        aria-label={`Novo saldo de ${s.ticker}`}
                        value={novos[s.ativo_id] ?? ""}
                        onChange={(e) => setNovos((n) => ({ ...n, [s.ativo_id]: e.target.value }))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {salvar.error ? <div className="erro largura-total">{(salvar.error as Error).message}</div> : null}
        <div className="acoes largura-total">
          <button type="submit" disabled={salvar.isPending || preenchidos.length === 0}>
            {salvar.isPending ? "Salvando…" : `Salvar saldos${preenchidos.length ? ` (${preenchidos.length})` : ""}`}
          </button>
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}
