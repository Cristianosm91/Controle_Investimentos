import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api, query } from "../../api";
import { invalidarDerivados } from "../../cadastros";
import { data as fmtData, moeda, numero } from "../../formato";
import type { PendenciaRendaFixa, Provento } from "../../tipos";
import { CampoData } from "../CampoData";
import { CampoCorretora } from "../Campos";
import { Modal } from "../Modal";

/** Juros semestrais do Tesouro: valor sugerido (exato no prefixado, pelo VNA no IPCA+) e sempre editável. */
function RegistrarJuros({ pendencia, aoFechar }: { pendencia: PendenciaRendaFixa; aoFechar: () => void }) {
  const cliente = useQueryClient();
  const [dia, setDia] = useState(pendencia.data);
  const [valor, setValor] = useState(pendencia.valor_sugerido === null ? "" : String(pendencia.valor_sugerido));
  const [irrf, setIrrf] = useState(pendencia.ir_sugerido === null ? "0" : String(pendencia.ir_sugerido));
  const [corretora, setCorretora] = useState(pendencia.corretora_id ? String(pendencia.corretora_id) : "");
  const salvar = useMutation({
    mutationFn: () =>
      api.post<Provento>("/proventos", {
        investidor_id: pendencia.investidor_id,
        ativo_id: pendencia.ativo_id,
        corretora_id: corretora ? Number(corretora) : null,
        data_pagamento: dia,
        evento: "JUROS_RF",
        valor: Number(valor),
        irrf: Number(irrf || 0),
        observacao: "Juros semestrais do Tesouro Direto",
      }),
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: ["proventos"] });
      invalidarDerivados(cliente);
      aoFechar();
    },
  });
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    salvar.mutate();
  };
  return (
    <Modal titulo={`Juros semestrais de ${pendencia.ticker}`} aoFechar={aoFechar}>
      <form className="formulario em-modal" onSubmit={enviar}>
        <p className="largura-total sutil">
          {pendencia.preco_sugerido !== null
            ? `Sugestão: ${numero(pendencia.preco_sugerido, 6)} por título × ${numero(pendencia.quantidade, 2)} título(s). `
            : "Sem estimativa para este título: informe o valor do extrato. "}
          O IR sugerido usa a alíquota regressiva de cada aplicação. Confira com o extrato e corrija se preciso.
        </p>
        <label>
          Data do pagamento
          <CampoData required title="Data do pagamento" valor={dia} aoMudar={setDia} />
        </label>
        <label>
          Valor bruto (R$)
          <input required type="number" step="0.01" min="0.01" value={valor} onChange={(e) => setValor(e.target.value)} />
        </label>
        <label>
          IR retido (R$)
          <input type="number" step="0.01" min="0" value={irrf} onChange={(e) => setIrrf(e.target.value)} />
        </label>
        <CampoCorretora valor={corretora} aoMudar={setCorretora} />
        {salvar.error ? <div className="erro largura-total">{(salvar.error as Error).message}</div> : null}
        <div className="acoes largura-total">
          <button type="submit" disabled={salvar.isPending}>
            {salvar.isPending ? "Salvando…" : "Registrar juros"}
          </button>
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** Vencimentos e juros semestrais que ainda não foram lançados: revisar e confirmar. */
export function PendenciasRendaFixa({
  filtro, nomeInvestidor, aoResgatar,
}: {
  filtro: string | undefined;
  nomeInvestidor: (id: number) => string | number;
  aoResgatar: (p: PendenciaRendaFixa) => void;
}) {
  const { data: pendencias = [], error } = useQuery({
    queryKey: ["renda-fixa-pendencias", filtro],
    queryFn: () => api.get<PendenciaRendaFixa[]>(`/renda-fixa/pendencias${query({ investidores: filtro })}`),
  });
  const [juros, setJuros] = useState<PendenciaRendaFixa | null>(null);
  if (error) return <div className="erro">{(error as Error).message}</div>;
  if (pendencias.length === 0) return null;
  return (
    <div className="painel">
      <h2>Pendências para confirmar</h2>
      <p className="sutil">Títulos vencidos com posição aberta e juros semestrais ainda não lançados. Os valores são sugestões: revise antes de confirmar.</p>
      <div className="tabela-container">
        <table className="tabela compacta">
          <thead>
            <tr>
              <th scope="col">Data</th>
              <th scope="col">Evento</th>
              <th scope="col">Título</th>
              <th scope="col">Investidor</th>
              <th scope="col" className="num">Quantidade</th>
              <th scope="col" className="num">Valor sugerido</th>
              <th scope="col">
                <span className="visualmente-oculto">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pendencias.map((p) => (
              <tr key={`${p.tipo}-${p.investidor_id}-${p.ativo_id}-${p.data}`}>
                <td>{fmtData(p.data)}</td>
                <td>{p.tipo === "VENCIMENTO" ? "Vencimento" : "Juros semestrais"}</td>
                <td>
                  <strong>{p.ticker}</strong>
                  {p.nome && <div className="sutil">{p.nome}</div>}
                </td>
                <td>{nomeInvestidor(p.investidor_id)}</td>
                <td className="num">{numero(p.quantidade, 8)}</td>
                <td className="num">{p.valor_sugerido === null ? <span className="sutil">informar</span> : moeda(p.valor_sugerido)}</td>
                <td className="num">
                  {p.tipo === "VENCIMENTO" ? (
                    <button type="button" className="secundario" onClick={() => aoResgatar(p)}>
                      Revisar resgate
                    </button>
                  ) : (
                    <button type="button" className="secundario" onClick={() => setJuros(p)}>
                      Registrar juros
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {juros && <RegistrarJuros pendencia={juros} aoFechar={() => setJuros(null)} />}
    </div>
  );
}
