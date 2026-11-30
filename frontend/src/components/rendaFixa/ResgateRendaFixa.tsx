import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../../api";
import { invalidarDerivados } from "../../cadastros";
import { data as fmtData, moeda, numero, percentual } from "../../formato";
import type { Operacao, PreviaResgate } from "../../tipos";
import { CampoData } from "../CampoData";
import { CampoCorretora } from "../Campos";
import { Modal } from "../Modal";
import { dataValida, hoje } from "./comum";

export interface AlvoRendaFixa {
  investidor_id: number;
  ativo_id: number;
  ticker: string;
  tesouro_tipo?: string | null;
}

type Modo = "total" | "valor" | "quantidade";

const centavos = (v: number) => Math.round(v * 100) / 100;

/** Campo com valor sugerido pela prévia que o usuário pode sobrescrever (vazio = usa a sugestão). */
function CampoSugerido({
  rotulo, sugerido, manual, aoMudar, passo = "0.01", dica,
}: {
  rotulo: string;
  sugerido: number | undefined;
  manual: string | null;
  aoMudar: (v: string | null) => void;
  passo?: string;
  dica?: string;
}) {
  return (
    <label>
      <span>
        {rotulo} <small className="sutil">{manual === null ? dica ?? "calculado · confira" : "editado por você"}</small>
      </span>
      <input
        type="number"
        step={passo}
        min="0"
        required
        aria-label={rotulo}
        value={manual ?? (sugerido === undefined ? "" : String(sugerido))}
        onChange={(e) => aoMudar(e.target.value)}
      />
      {manual !== null && (
        <button type="button" className="link" onClick={() => aoMudar(null)}>
          usar o valor calculado
        </button>
      )}
    </label>
  );
}

export function ResgateRendaFixa({
  alvo, aoFechar, inicial,
}: {
  alvo: AlvoRendaFixa;
  aoFechar: () => void;
  inicial?: { data?: string; preco?: number | null };
}) {
  const cliente = useQueryClient();
  const tesouro = !!alvo.tesouro_tipo;
  const [data, setData] = useState(inicial?.data ?? hoje());
  const [modo, setModo] = useState<Modo>("total");
  const [valor, setValor] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [preco, setPreco] = useState<string | null>(inicial?.preco ? String(inicial.preco) : null);
  const [ir, setIr] = useState<string | null>(null);
  const [iof, setIof] = useState<string | null>(null);
  const [taxas, setTaxas] = useState("0");
  const [corretora, setCorretora] = useState("");
  const [observacao, setObservacao] = useState("");

  const corpoPrevia = {
    investidor_id: alvo.investidor_id,
    ativo_id: alvo.ativo_id,
    data,
    quantidade: modo === "quantidade" ? Number(quantidade) : undefined,
    valor_bruto: modo === "valor" ? Number(valor) : undefined,
    preco: preco !== null && Number(preco) > 0 ? Number(preco) : undefined,
  };
  const habilitada = dataValida(data)
    && (modo === "total" || (modo === "valor" && Number(valor) > 0) || (modo === "quantidade" && Number(quantidade) > 0));
  const previa = useQuery({
    queryKey: ["resgate-previa", corpoPrevia],
    queryFn: () => api.post<PreviaResgate>("/renda-fixa/resgates/previa", corpoPrevia),
    enabled: habilitada,
    retry: false,
    placeholderData: (anterior) => anterior,
  });
  const p = previa.data;

  const qtdEfetiva = modo === "quantidade" ? Number(quantidade) : (p?.quantidade ?? 0);
  const precoEfetivo = preco !== null ? Number(preco) : (p?.preco ?? 0);
  const irEfetivo = ir !== null ? Number(ir) : (p?.ir ?? 0);
  const iofEfetivo = iof !== null ? Number(iof) : (p?.iof ?? 0);
  const bruto = centavos(qtdEfetiva * precoEfetivo);
  const liquido = bruto - irEfetivo - iofEfetivo - Number(taxas || 0);

  const salvar = useMutation({
    mutationFn: () =>
      api.post<Operacao>("/renda-fixa/resgates", {
        investidor_id: alvo.investidor_id,
        ativo_id: alvo.ativo_id,
        corretora_id: corretora ? Number(corretora) : null,
        data,
        quantidade: qtdEfetiva,
        preco: precoEfetivo,
        ir: irEfetivo,
        iof: iofEfetivo,
        taxas: Number(taxas || 0),
        observacao: observacao || null,
      }),
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: ["operacoes"] });
      invalidarDerivados(cliente);
      aoFechar();
    },
  });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    salvar.mutate();
  };

  return (
    <Modal titulo={`Resgatar ${alvo.ticker}`} aoFechar={aoFechar} largo>
      <form className="formulario em-modal" onSubmit={enviar}>
        <p className="largura-total sutil">
          Os valores abaixo são calculados com o {tesouro ? "PU oficial do Tesouro" : "valor da cota"} na data e o IR/IOF de cada
          aplicação (as mais antigas saem primeiro). Confira com o extrato e edite o que for diferente antes de confirmar.
        </p>
        <label>
          Data do resgate
          <CampoData required title="Data do resgate" valor={data} aoMudar={setData} />
        </label>
        <fieldset className="largura-total">
          <legend>Quanto resgatar</legend>
          {([
            ["total", "Tudo"],
            ["valor", "Por valor bruto"],
            ["quantidade", tesouro ? "Por quantidade de títulos" : "Por quantidade de cotas"],
          ] as [Modo, string][]).map(([id, rotulo]) => (
            <label key={id} className="check">
              <input type="radio" name="modo-resgate" checked={modo === id} onChange={() => setModo(id)} />
              {rotulo}
            </label>
          ))}
        </fieldset>
        {modo === "valor" && (
          <label>
            Valor bruto desejado (R$)
            <input required type="number" step="0.01" min="0.01" value={valor} onChange={(e) => setValor(e.target.value)} />
          </label>
        )}
        <label>
          <span>
            {tesouro ? "Quantidade de títulos" : "Quantidade de cotas"}{" "}
            <small className="sutil">
              {modo === "quantidade" ? "informada por você" : "calculada · confira"}
              {p && ` · disponível ${numero(p.quantidade_disponivel, 8)}`}
            </small>
          </span>
          <input
            type="number"
            step="any"
            min="0.00000001"
            required
            value={modo === "quantidade" ? quantidade : p ? String(p.quantidade) : ""}
            onChange={(e) => {
              setModo("quantidade");
              setQuantidade(e.target.value);
            }}
          />
        </label>
        <CampoSugerido
          rotulo={tesouro ? "PU de venda (R$)" : "Cota na data"}
          sugerido={p?.preco}
          manual={preco}
          aoMudar={setPreco}
          passo="any"
          dica={p ? `${tesouro ? "oficial" : "calculada"}${p.preco_data && p.preco_data !== data ? ` de ${fmtData(p.preco_data)}` : ""}` : undefined}
        />
        <CampoSugerido rotulo="IR retido (R$)" sugerido={p?.ir} manual={ir} aoMudar={setIr} dica={p?.isento_ir ? "isento" : undefined} />
        <CampoSugerido rotulo="IOF (R$)" sugerido={p?.iof} manual={iof} aoMudar={setIof} />
        <label>
          Outras taxas (R$)
          <input type="number" step="0.01" min="0" value={taxas} onChange={(e) => setTaxas(e.target.value)} />
        </label>
        <CampoCorretora valor={corretora} aoMudar={setCorretora} />
        <label className="largura-total">
          <span>
            Observação <small className="sutil">opcional</small>
          </span>
          <input maxLength={120} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
        </label>

        {previa.error && <div className="erro largura-total">{(previa.error as Error).message}</div>}
        {p && (
          <div className="largura-total" aria-live="polite">
            <div className="cards">
              <div className="card">
                <span>Valor bruto</span>
                <strong>{moeda(bruto)}</strong>
                <small className="sutil">custo {moeda(p.custo)} · rendimento {moeda(p.rendimento)}</small>
              </div>
              <div className="card">
                <span>IR + IOF + taxas</span>
                <strong>{moeda(irEfetivo + iofEfetivo + Number(taxas || 0))}</strong>
              </div>
              <div className="card">
                <span>Valor líquido</span>
                <strong>{moeda(liquido)}</strong>
              </div>
            </div>
            <p className="sutil">
              Preço sugerido: {p.preco_fonte}
              {p.preco_data ? ` de ${fmtData(p.preco_data)}` : ""} ({numero(p.preco, 8)}).
            </p>
            {p.avisos.map((a) => (
              <p key={a} className="aviso">
                {a}
              </p>
            ))}
            <details>
              <summary>Detalhe por aplicação ({p.lotes.length})</summary>
              <div className="tabela-container">
                <table className="tabela compacta">
                  <thead>
                    <tr>
                      <th scope="col">Aplicação</th>
                      <th scope="col" className="num">Quantidade</th>
                      <th scope="col" className="num">Custo</th>
                      <th scope="col" className="num">Bruto</th>
                      <th scope="col" className="num">Dias</th>
                      <th scope="col" className="num">IOF</th>
                      <th scope="col" className="num">IR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.lotes.map((l) => (
                      <tr key={`${l.data}-${l.quantidade}`}>
                        <td>{fmtData(l.data)}</td>
                        <td className="num">{numero(l.quantidade, 8)}</td>
                        <td className="num">{moeda(l.custo)}</td>
                        <td className="num">{moeda(l.bruto)}</td>
                        <td className="num">{l.dias}</td>
                        <td className="num">
                          {moeda(l.iof)}
                          {l.aliquota_iof > 0 && <div className="sutil">{percentual(l.aliquota_iof)}</div>}
                        </td>
                        <td className="num">
                          {moeda(l.ir)}
                          <div className="sutil">{percentual(l.aliquota_ir)}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        )}
        {salvar.error ? <div className="erro largura-total">{(salvar.error as Error).message}</div> : null}
        <div className="acoes largura-total">
          <button type="submit" disabled={salvar.isPending || !p || previa.isFetching || qtdEfetiva <= 0}>
            {salvar.isPending ? "Salvando…" : "Confirmar resgate"}
          </button>
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}
