import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { api, query } from "../../api";
import { invalidarDerivados, paraFracao, useAtivos, useDominio } from "../../cadastros";
import { data as fmtData, moeda, numero, percentual } from "../../formato";
import type { AplicacaoCriada, CatalogoTesouro, Cota, PrecoTesouro } from "../../tipos";
import { CampoData } from "../CampoData";
import { CampoCorretora, CampoInvestidor } from "../Campos";
import { Modal } from "../Modal";
import { SeletorPesquisavel } from "../SeletorPesquisavel";
import { dataValida, fracaoTesouro, hoje, useInvestidorPadrao } from "./comum";

export type AbaAplicacao = "tesouro" | "novo" | "existente";

const cotas = (valor: number, cota: number) => Math.round((valor / cota) * 1e8) / 1e8;

interface Modelo {
  rotulo: string;
  tipo: string;
  indexador: string;
  pct: string;
  taxa: string;
  liquidez: boolean;
  isento: boolean;
}

const MODELOS: Modelo[] = [
  { rotulo: "CDB liquidez diária (100% CDI)", tipo: "CDB", indexador: "CDI", pct: "100", taxa: "", liquidez: true, isento: false },
  { rotulo: "CDB pós-fixado (% do CDI)", tipo: "CDB", indexador: "CDI", pct: "110", taxa: "", liquidez: false, isento: false },
  { rotulo: "CDB prefixado", tipo: "CDB", indexador: "PRE", pct: "", taxa: "12", liquidez: false, isento: false },
  { rotulo: "CDB IPCA+", tipo: "CDB", indexador: "IPCA", pct: "100", taxa: "6", liquidez: false, isento: false },
  { rotulo: "LCI/LCA (% do CDI)", tipo: "LCI", indexador: "CDI", pct: "95", taxa: "", liquidez: false, isento: true },
  { rotulo: "Poupança", tipo: "Poupança", indexador: "", pct: "", taxa: "", liquidez: true, isento: true },
  { rotulo: "Previdência ou outro (saldo manual)", tipo: "PREV", indexador: "", pct: "", taxa: "", liquidez: false, isento: false },
];
const TIPOS = ["CDB", "LCI", "LCA", "LC", "CRI", "CRA", "Debênture", "Poupança", "PREV", "Outro"];
const ISENTOS = ["LCI", "LCA", "CRI", "CRA", "POUPANÇA"];

interface Comum {
  investidor_id: string;
  corretora_id: string;
  data: string;
  valor: string;
  taxas: string;
  observacao: string;
}

interface AbaProps {
  comum: Comum;
  mudarComum: (p: Partial<Comum>) => void;
  aoFechar: () => void;
  ativoInicial?: number;
}

function CamposComuns({ c, mudar }: { c: Comum; mudar: (p: Partial<Comum>) => void }) {
  return (
    <>
      <CampoInvestidor valor={c.investidor_id} aoMudar={(v) => mudar({ investidor_id: v })} />
      <CampoCorretora valor={c.corretora_id} aoMudar={(v) => mudar({ corretora_id: v })} />
      <label>
        Data da aplicação
        <CampoData required title="Data da aplicação" valor={c.data} aoMudar={(v) => mudar({ data: v })} />
      </label>
      <label>
        Valor aplicado (R$)
        <input required type="number" step="0.01" min="0.01" value={c.valor} onChange={(e) => mudar({ valor: e.target.value })} />
      </label>
    </>
  );
}

function CamposFinais({ c, mudar }: { c: Comum; mudar: (p: Partial<Comum>) => void }) {
  return (
    <>
      <label>
        Taxas <small className="sutil">corretagem/custódia pagas na aplicação</small>
        <input type="number" step="0.01" min="0" value={c.taxas} onChange={(e) => mudar({ taxas: e.target.value })} />
      </label>
      <label className="largura-total">
        Observação <small className="sutil">opcional</small>
        <input maxLength={200} value={c.observacao} onChange={(e) => mudar({ observacao: e.target.value })} />
      </label>
    </>
  );
}

interface PropsQuantidadePreco {
  rotuloPreco: string;
  preco: string;
  precoAuto: boolean;
  aoMudarPreco: (v: string) => void;
  aoRestaurarPreco: () => void;
  quantidade: string;
  quantidadeAuto: boolean;
  aoMudarQuantidade: (v: string) => void;
  aoRestaurarQuantidade: () => void;
  valorInformado: number;
  casas: number;
}

/** Quantidade e preço calculados, mas editáveis: o usuário confere com a nota/extrato e corrige se preciso. */
function QuantidadePreco(p: PropsQuantidadePreco) {
  const efetivo = Number(p.quantidade || 0) * Number(p.preco || 0);
  const diferenca = efetivo - p.valorInformado;
  return (
    <>
      <label>
        {p.rotuloPreco}
        <input
          required
          type="number"
          step="any"
          min="0.00000001"
          aria-label={p.rotuloPreco}
          value={p.preco}
          onChange={(e) => p.aoMudarPreco(e.target.value)}
        />
        {!p.precoAuto && (
          <button type="button" className="link" onClick={p.aoRestaurarPreco}>
            usar o valor oficial
          </button>
        )}
      </label>
      <label>
        <span>
          Quantidade{" "}
          <small className="sutil">{p.quantidadeAuto ? "calculada · confira" : "editada por você"}</small>
        </span>
        <input
          required
          type="number"
          step="any"
          min="0.00000001"
          aria-label="Quantidade"
          value={p.quantidade}
          onChange={(e) => p.aoMudarQuantidade(e.target.value)}
        />
        {!p.quantidadeAuto && (
          <button type="button" className="link" onClick={p.aoRestaurarQuantidade}>
            recalcular pelo valor
          </button>
        )}
      </label>
      <p className="largura-total sutil" aria-live="polite">
        Valor efetivo = {numero(Number(p.quantidade || 0), p.casas)} × {numero(Number(p.preco || 0), 8)} ={" "}
        <strong>{moeda(efetivo)}</strong>
        {p.valorInformado > 0 && Math.abs(diferenca) >= 0.01 && (
          <> · {diferenca > 0 ? "acima" : "abaixo"} do valor informado em {moeda(Math.abs(diferenca))}</>
        )}
      </p>
    </>
  );
}

/** Estado de um valor sugerido (oficial/calculado) que o usuário pode sobrescrever. */
function useSugerido(sugerido: string) {
  const [valor, setValor] = useState(sugerido);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (auto) setValor(sugerido);
  }, [auto, sugerido]);
  return {
    valor,
    auto,
    editar: (v: string) => {
      setValor(v);
      setAuto(false);
    },
    restaurar: () => setAuto(true),
  };
}

function useSalvarAplicacao(aoFechar: () => void) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (corpo: object) => api.post<AplicacaoCriada>("/renda-fixa/aplicacoes", corpo),
    onSuccess: () => {
      for (const chave of ["ativos", "operacoes", "tesouro-titulos"]) cliente.invalidateQueries({ queryKey: [chave] });
      invalidarDerivados(cliente);
      aoFechar();
    },
  });
}

const corpoComum = (c: Comum) => ({
  investidor_id: Number(c.investidor_id),
  corretora_id: c.corretora_id ? Number(c.corretora_id) : null,
  data: c.data,
  taxas: Number(c.taxas || 0),
  observacao: c.observacao || null,
});

function Rodape({ salvando, erro, aoFechar }: { salvando: boolean; erro: unknown; aoFechar: () => void }) {
  return (
    <>
      {erro ? <div className="erro largura-total">{(erro as Error).message}</div> : null}
      <div className="acoes largura-total">
        <button type="submit" disabled={salvando}>
          {salvando ? "Salvando…" : "Confirmar aplicação"}
        </button>
        <button type="button" className="secundario" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </>
  );
}

// ---------- Tesouro Direto ----------

function AbaTesouro({ comum, mudarComum, aoFechar }: AbaProps) {
  const { data: dominio } = useDominio();
  const catalogo = useQuery({
    queryKey: ["tesouro-titulos"],
    queryFn: () => api.get<CatalogoTesouro>("/renda-fixa/tesouro/titulos"),
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
  const [manual, setManual] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [tipoManual, setTipoManual] = useState("Tesouro Selic");
  const [vencManual, setVencManual] = useState("");
  const usarManual = manual || !!catalogo.error;
  const [tipo, vencimento] = usarManual ? [tipoManual, vencManual] : titulo.split("|");
  const pronto = !!tipo && !!vencimento && dataValida(vencimento) && dataValida(comum.data);
  const preco = useQuery({
    queryKey: ["tesouro-preco", tipo, vencimento, comum.data],
    queryFn: () => api.get<PrecoTesouro>(`/renda-fixa/tesouro/preco${query({ tipo, vencimento, data: comum.data })}`),
    enabled: pronto,
    retry: false,
  });
  const pu = useSugerido(preco.data?.pu_compra ? String(preco.data.pu_compra) : "");
  const valor = Number(comum.valor || 0);
  const qtd = useSugerido(valor > 0 && Number(pu.valor) > 0 ? String(fracaoTesouro(valor, Number(pu.valor))) : "");
  const salvar = useSalvarAplicacao(aoFechar);
  const taxa = preco.data?.taxa_compra;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const taxaContratada = taxa !== null && taxa !== undefined && pu.auto ? `Taxa contratada ${percentual(taxa)} a.a.` : null;
    salvar.mutate({
      ...corpoComum(comum),
      observacao: comum.observacao || taxaContratada,
      quantidade: Number(qtd.valor),
      preco: Number(pu.valor),
      tesouro: { tipo, vencimento },
    });
  };

  return (
    <form className="formulario em-modal" onSubmit={enviar}>
      {catalogo.error ? (
        <div className="aviso largura-total">{(catalogo.error as Error).message}</div>
      ) : (
        <label className="check largura-total">
          <input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} />
          Título fora da lista (informar tipo e vencimento)
        </label>
      )}
      {usarManual ? (
        <>
          <label>
            Título
            <SeletorPesquisavel value={tipoManual} onChange={(e) => setTipoManual(e.target.value)}>
              {(dominio?.tipos_tesouro ?? []).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </SeletorPesquisavel>
          </label>
          <label>
            Vencimento
            <CampoData required title="Vencimento do título" valor={vencManual} aoMudar={setVencManual} />
          </label>
        </>
      ) : (
        <label className="largura-total">
          <span>
            Título {catalogo.data && <small className="sutil">preços de {fmtData(catalogo.data.data_base)}</small>}
          </span>
          <SeletorPesquisavel required value={titulo} onChange={(e) => setTitulo(e.target.value)}>
            <option value="">{catalogo.isLoading ? "Carregando títulos…" : "—"}</option>
            {(catalogo.data?.titulos ?? []).map((t) => (
              <option key={`${t.tipo}|${t.vencimento}`} value={`${t.tipo}|${t.vencimento}`}>
                {`${t.nome} · vence ${fmtData(t.vencimento)}${t.taxa_compra !== null ? ` · taxa ${percentual(t.taxa_compra)}` : " · fora de venda"}${t.ativo_id ? " · em carteira" : ""}`}
              </option>
            ))}
          </SeletorPesquisavel>
        </label>
      )}
      <CamposComuns c={comum} mudar={mudarComum} />
      <QuantidadePreco
        rotuloPreco="PU de compra (R$)"
        preco={pu.valor}
        precoAuto={pu.auto}
        aoMudarPreco={pu.editar}
        aoRestaurarPreco={pu.restaurar}
        quantidade={qtd.valor}
        quantidadeAuto={qtd.auto}
        aoMudarQuantidade={qtd.editar}
        aoRestaurarQuantidade={qtd.restaurar}
        valorInformado={valor}
        casas={2}
      />
      <p className="largura-total sutil" aria-live="polite">
        {preco.isFetching && "Buscando PU oficial…"}
        {preco.error && <span className="negativo">{(preco.error as Error).message}: informe o PU do extrato.</span>}
        {preco.data && (
          <>
            PU oficial de compra em {fmtData(preco.data.data)}
            {preco.data.data !== comum.data && " (último publicado até a data)"}: {moeda(preco.data.pu_compra)}
            {taxa !== null && taxa !== undefined && <> · taxa de {percentual(taxa)} ao ano</>}. A quantidade usa frações de
            0,01 título: se o seu extrato mostrar outra quantidade ou PU, corrija acima.
          </>
        )}
      </p>
      <CamposFinais c={comum} mudar={mudarComum} />
      <Rodape salvando={salvar.isPending} erro={salvar.error} aoFechar={aoFechar} />
    </form>
  );
}

// ---------- Título novo (CDB, LCI, LCA...) ----------

interface FormNovo {
  tipo: string;
  emissor: string;
  indexador: string;
  pct: string;
  taxa: string;
  vencimento: string;
  liquidez: boolean;
  isento: boolean;
  ticker: string;
}

function AbaNovo({ comum, mudarComum, aoFechar }: AbaProps) {
  const { data: dominio } = useDominio();
  const [f, setF] = useState<FormNovo>({
    tipo: "CDB", emissor: "", indexador: "CDI", pct: "100", taxa: "", vencimento: "", liquidez: false, isento: false, ticker: "",
  });
  const mudar = (p: Partial<FormNovo>) => setF((a) => ({ ...a, ...p }));
  const salvar = useSalvarAplicacao(aoFechar);
  const valor = Number(comum.valor || 0);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    salvar.mutate({
      ...corpoComum(comum),
      quantidade: valor,
      preco: 1,
      novo: {
        tipo: f.tipo,
        emissor: f.emissor || null,
        ticker: f.ticker || null,
        indexador: f.indexador || null,
        indexador_pct: f.indexador && f.indexador !== "PRE" ? paraFracao(f.pct || "100") : null,
        taxa_aa: f.indexador && f.taxa !== "" ? paraFracao(f.taxa) : null,
        data_vencimento: f.vencimento || null,
        isento_ir: f.isento,
        liquidez_diaria: f.liquidez,
      },
    });
  };

  return (
    <form className="formulario em-modal" onSubmit={enviar}>
      <div className="largura-total">
        <span className="sutil">Modelos prontos: preenchem os campos abaixo; ajuste o que for diferente.</span>
        <div className="acoes" style={{ marginTop: "0.4rem" }}>
          {MODELOS.map((m) => (
            <button
              key={m.rotulo}
              type="button"
              className="secundario"
              onClick={() => mudar({ tipo: m.tipo, indexador: m.indexador, pct: m.pct, taxa: m.taxa, liquidez: m.liquidez, isento: m.isento })}
            >
              {m.rotulo}
            </button>
          ))}
        </div>
      </div>
      <label>
        Tipo
        <input
          required
          maxLength={20}
          list="tipos-renda-fixa"
          value={f.tipo}
          onChange={(e) => mudar({ tipo: e.target.value, isento: ISENTOS.includes(e.target.value.toUpperCase()) })}
        />
        <datalist id="tipos-renda-fixa">
          {TIPOS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </label>
      <label>
        <span>
          Emissor <small className="sutil">banco ou empresa</small>
        </span>
        <input maxLength={60} value={f.emissor} onChange={(e) => mudar({ emissor: e.target.value })} />
      </label>
      <label>
        Rendimento
        <SeletorPesquisavel value={f.indexador} onChange={(e) => mudar({ indexador: e.target.value })}>
          {Object.entries(dominio?.indexadores ?? {}).map(([codigo, rotulo]) => (
            <option key={codigo} value={codigo}>
              {rotulo}
            </option>
          ))}
          <option value="">Saldo manual (atualizo pelo extrato)</option>
        </SeletorPesquisavel>
      </label>
      {f.indexador && f.indexador !== "PRE" && (
        <label>
          % do índice
          <input required type="number" step="any" min="0.01" value={f.pct} onChange={(e) => mudar({ pct: e.target.value })} />
        </label>
      )}
      {f.indexador && (
        <label>
          <span>
            Taxa a.a. (%) {f.indexador !== "PRE" && <small className="sutil">adicional</small>}
          </span>
          <input type="number" step="any" required={f.indexador === "PRE"} value={f.taxa} onChange={(e) => mudar({ taxa: e.target.value })} />
        </label>
      )}
      <label>
        <span>
          Vencimento <small className="sutil">opcional</small>
        </span>
        <CampoData title="Vencimento do título" valor={f.vencimento} aoMudar={(v) => mudar({ vencimento: v })} />
      </label>
      <label>
        <span>
          Código <small className="sutil">opcional; gerado se vazio</small>
        </span>
        <input maxLength={20} value={f.ticker} onChange={(e) => mudar({ ticker: e.target.value.toUpperCase() })} />
      </label>
      <label className="check">
        <input type="checkbox" checked={f.liquidez} onChange={(e) => mudar({ liquidez: e.target.checked })} />
        Liquidez diária
      </label>
      <label className="check">
        <input type="checkbox" checked={f.isento} onChange={(e) => mudar({ isento: e.target.checked })} />
        Isento de IR (LCI, LCA, CRI, CRA, poupança…)
      </label>
      <CamposComuns c={comum} mudar={mudarComum} />
      {valor > 0 && (
        <p className="largura-total sutil">
          O título começa com cota 1,00 na data da aplicação: {moeda(valor)} = {numero(valor, 2)} cotas.{" "}
          {f.indexador ? "O rendimento é calculado pelo indexador." : "Atualize o saldo pelo extrato em Atualizar saldos."}
        </p>
      )}
      <CamposFinais c={comum} mudar={mudarComum} />
      <Rodape salvando={salvar.isPending} erro={salvar.error} aoFechar={aoFechar} />
    </form>
  );
}

// ---------- Aporte em título existente ----------

function AbaExistente({ comum, mudarComum, aoFechar, ativoInicial }: AbaProps) {
  const { data: ativos = [] } = useAtivos();
  const personalizados = useMemo(
    () => ativos.filter((a) => !a.cotacao_automatica && a.classe !== "CRIPTO" && a.moeda === "BRL"),
    [ativos],
  );
  const [ativoId, setAtivoId] = useState(ativoInicial ? String(ativoInicial) : "");
  const ativo = personalizados.find((a) => String(a.id) === ativoId);
  const cota = useQuery({
    queryKey: ["cota", ativo?.id, comum.data, "C"],
    queryFn: () => api.get<Cota>(`/ativos/${ativo!.id}/cota${query({ data: comum.data, evento: "C" })}`),
    enabled: !!ativo && dataValida(comum.data),
    retry: false,
  });
  const preco = useSugerido(cota.data ? String(cota.data.cota) : "");
  const valor = Number(comum.valor || 0);
  const tesouro = !!ativo?.tesouro_tipo;
  const p = Number(preco.valor);
  const qtd = useSugerido(valor > 0 && p > 0 ? String(tesouro ? fracaoTesouro(valor, p) : cotas(valor, p)) : "");
  const salvar = useSalvarAplicacao(aoFechar);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    salvar.mutate({ ...corpoComum(comum), quantidade: Number(qtd.valor), preco: Number(preco.valor), ativo_id: Number(ativoId) });
  };

  return (
    <form className="formulario em-modal" onSubmit={enviar}>
      <label className="largura-total">
        Título
        <SeletorPesquisavel required value={ativoId} onChange={(e) => setAtivoId(e.target.value)}>
          <option value="">—</option>
          {personalizados.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nome ? `${a.ticker} · ${a.nome}` : a.ticker}
            </option>
          ))}
        </SeletorPesquisavel>
      </label>
      <CamposComuns c={comum} mudar={mudarComum} />
      <QuantidadePreco
        rotuloPreco={tesouro ? "PU de compra (R$)" : "Cota na data"}
        preco={preco.valor}
        precoAuto={preco.auto}
        aoMudarPreco={preco.editar}
        aoRestaurarPreco={preco.restaurar}
        quantidade={qtd.valor}
        quantidadeAuto={qtd.auto}
        aoMudarQuantidade={qtd.editar}
        aoRestaurarQuantidade={qtd.restaurar}
        valorInformado={valor}
        casas={tesouro ? 2 : 8}
      />
      {cota.error && <p className="largura-total negativo">{(cota.error as Error).message}</p>}
      <CamposFinais c={comum} mudar={mudarComum} />
      <Rodape salvando={salvar.isPending} erro={salvar.error} aoFechar={aoFechar} />
    </form>
  );
}

// ---------- Modal ----------

const ABAS: { id: AbaAplicacao; rotulo: string }[] = [
  { id: "tesouro", rotulo: "Tesouro Direto" },
  { id: "novo", rotulo: "CDB, LCI, LCA e outros" },
  { id: "existente", rotulo: "Aporte em título existente" },
];

export function NovaAplicacao({
  aoFechar, abaInicial = "tesouro", ativoInicial, investidorInicial,
}: {
  aoFechar: () => void;
  abaInicial?: AbaAplicacao;
  ativoInicial?: number;
  investidorInicial?: number;
}) {
  const padrao = useInvestidorPadrao();
  const [aba, setAba] = useState<AbaAplicacao>(abaInicial);
  const [comum, setComum] = useState<Comum>({
    investidor_id: investidorInicial ? String(investidorInicial) : padrao,
    corretora_id: "",
    data: hoje(),
    valor: "",
    taxas: "0",
    observacao: "",
  });
  const mudarComum = (p: Partial<Comum>) => setComum((a) => ({ ...a, ...p }));
  const props = { comum, mudarComum, aoFechar, ativoInicial };
  return (
    <Modal titulo="Nova aplicação em renda fixa" aoFechar={aoFechar} largo>
      <div className="abas" role="tablist" aria-label="Tipo de aplicação">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={aba === a.id}
            className={aba === a.id ? "aba ativa" : "aba"}
            onClick={() => setAba(a.id)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      {aba === "tesouro" && <AbaTesouro {...props} />}
      {aba === "novo" && <AbaNovo {...props} />}
      {aba === "existente" && <AbaExistente {...props} />}
    </Modal>
  );
}
