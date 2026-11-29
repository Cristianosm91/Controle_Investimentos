import { SeletorPesquisavel } from "../SeletorPesquisavel";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, query } from "../../api";
import { confirmarCorrecaoMoeda, invalidarDerivados, useAtivos } from "../../cadastros";
import { useInvestidor } from "../../InvestidorContext";
import type { Posicao } from "../../tipos";
import { TIPOS_FII } from "../Exposicao";

const BOLSAS = ["BVMF", "NASDAQ", "NYSE", "NYSEARCA", "NYSEAMERICAN", "BATS"];
const CLASSES_CONHECIDAS = [
  "AÇÃO", "BDR", "ETF", "ETF_US", "FII", "FIAGRO", "OPÇÃO", "REIT", "STOCK", "CRIPTO", "R.FIXA",
];

export function ClassesAtivos() {
  const cliente = useQueryClient();
  const { filtro } = useInvestidor();
  const [mostrarTodos, setMostrarTodos] = useState(false);
  const [busca, setBusca] = useState("");
  const cadastros = useAtivos();
  const { data: ativos = [], isLoading, error } = useQuery({
    queryKey: ["posicoes", "classes", filtro],
    queryFn: () =>
      api.get<Posicao[]>(
        `/posicoes${query({ investidores: filtro, agrupar: "ativo", somente_abertas: true })}`,
      ),
  });
  const { data: classesDisponiveis = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: () => api.get<string[]>("/classes"),
  });
  const alterarClasse = useMutation({
    mutationFn: ({ id, ...campos }: {
      id: number;
      classe?: string;
      mercado?: string | null;
      moeda?: string;
      confirmar_correcao_moeda?: boolean;
      classe_exposicao?: string | null;
      tipo_fii?: string | null;
      setor?: string | null;
      subsetor?: string | null;
    }) =>
      api.patch(`/ativos/${id}/classe`, campos),
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: ["ativos"] });
      cliente.invalidateQueries({ queryKey: ["classes"] });
      cliente.invalidateQueries({ queryKey: ["valor-investido"] });
      cliente.invalidateQueries({ queryKey: ["operacoes"] });
      cliente.invalidateQueries({ queryKey: ["proventos"] });
      invalidarDerivados(cliente);
    },
  });
  const classes = [...new Set([...classesDisponiveis, ...CLASSES_CONHECIDAS])].sort();
  const idsAbertos = new Set(ativos.map((ativo) => ativo.ativo_id));
  const buscaNormalizada = busca.trim().toUpperCase();
  const cadastro = (id: number) => cadastros.data?.find((item) => item.id === id);
  const itens = mostrarTodos
    ? (cadastros.data ?? [])
        .filter((ativo) => !buscaNormalizada || ativo.ticker.includes(buscaNormalizada))
        .map((ativo) => ({
          id: ativo.id,
          ticker: ativo.ticker,
          classe: ativo.classe,
          mercado: ativo.mercado,
          moeda: ativo.moeda,
          aberta: error ? null : idsAbertos.has(ativo.id),
          classe_exposicao: ativo.classe_exposicao ?? null,
          tipo_fii: ativo.tipo_fii ?? null,
          tipo_fii_inferido: null as string | null,
          setor: ativo.setor ?? null,
          subsetor: ativo.subsetor ?? null,
        }))
    : ativos.map((ativo) => ({
        id: ativo.ativo_id,
        ticker: ativo.ticker,
        classe: ativo.classe,
        mercado: cadastro(ativo.ativo_id)?.mercado ?? null,
        moeda: ativo.moeda,
        aberta: true,
        classe_exposicao: cadastro(ativo.ativo_id)?.classe_exposicao ?? null,
        tipo_fii: cadastro(ativo.ativo_id)?.tipo_fii ?? null,
        tipo_fii_inferido: ativo.tipo_fii_inferido ? ativo.tipo_fii ?? null : null,
        setor: ativo.setor ?? null,
        subsetor: ativo.subsetor ?? null,
      }));

  const selecionarClasse = (ativo: { id: number; ticker: string; classe: string }, classe: string) => {
    if (
      classe !== ativo.classe &&
      confirm(
        `Alterar a classe de ${ativo.ticker} de ${ativo.classe} para ${classe}? ` +
          "A alteração afeta o histórico do ativo em operações, proventos e cálculos.",
      )
    ) {
      alterarClasse.mutate({ id: ativo.id, classe });
    }
  };

  return (
    <>
      {error && <div className="erro">{error.message}</div>}
      {cadastros.error && <div className="erro">{cadastros.error.message}</div>}
      {alterarClasse.error && <div className="erro">{alterarClasse.error.message}</div>}
      <div className="acoes">
        <label>
          Exibir
          <SeletorPesquisavel value={mostrarTodos ? "todos" : "abertos"} onChange={(e) => setMostrarTodos(e.target.value === "todos")}>
            <option value="abertos">Posições abertas</option>
            <option value="todos">Todos os ativos</option>
          </SeletorPesquisavel>
        </label>
        {mostrarTodos && (
          <input
            aria-label="Buscar ativo por ticker"
            placeholder="Buscar ticker"
            value={busca}
            onChange={(e) => setBusca(e.target.value.toUpperCase())}
          />
        )}
      </div>
      <p className="sutil">
        Setor e subsetor não são obtidos automaticamente pelas fontes atuais. Preencha-os para habilitar a exposição setorial;
        o tipo de FII pode ser inferido por esses campos ou pelo segmento disponível nos fundamentos.
      </p>
      {isLoading || (mostrarTodos && cadastros.isLoading) ? (
        <p>Carregando…</p>
      ) : (
        <div className="tabela-container">
          <table className="tabela compacta">
            <thead>
              <tr>
                <th>Ticker</th>
                <th>Classe</th>
                <th>Bolsa</th>
                <th>Moeda</th>
                <th>Setor</th>
                <th>Subsetor</th>
                <th title="Classe que o ativo representa na alocação (books, ARCA/KRAKEN e exposição real). Não muda IR nem filtros.">
                  Exposição real
                </th>
                <th title="Tipo do FII para a exposição; automático = inferido do setor/subsetor.">Tipo de FII</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((ativo) => {
                const bolsa = ativo.mercado ?? "";
                return (
                <tr key={ativo.id}>
                  <td>
                    {ativo.ticker}
                    {ativo.aberta === false && (
                      <span className="etiqueta" title="Para os investidores selecionados">
                        Sem posição aberta
                      </span>
                    )}
                    {ativo.aberta === null && <span className="etiqueta">Situação indisponível</span>}
                  </td>
                  <td>
                    <SeletorPesquisavel
                      aria-label={`Classe de ${ativo.ticker}`}
                      value={ativo.classe}
                      disabled={alterarClasse.isPending}
                      onChange={(e) => selecionarClasse(ativo, e.target.value)}
                    >
                      {!classes.includes(ativo.classe) && <option value={ativo.classe}>{ativo.classe}</option>}
                      {classes.map((classe) => (
                        <option key={classe} value={classe}>
                          {classe}
                        </option>
                      ))}
                    </SeletorPesquisavel>
                  </td>
                  <td>
                    <SeletorPesquisavel
                      aria-label={`Bolsa de ${ativo.ticker}`}
                      value={bolsa}
                      disabled={alterarClasse.isPending}
                      onChange={(e) => {
                        const novaBolsa = e.target.value;
                        if (
                          novaBolsa !== bolsa &&
                          confirm(`Alterar a bolsa de ${ativo.ticker} para ${novaBolsa || "Sem bolsa"}?`)
                        ) {
                          alterarClasse.mutate({ id: ativo.id, mercado: novaBolsa || null });
                        }
                      }}
                    >
                      <option value="">Sem bolsa</option>
                      {bolsa && !BOLSAS.includes(bolsa) && <option value={bolsa}>{bolsa}</option>}
                      {BOLSAS.map((mercado) => (
                        <option key={mercado} value={mercado}>{mercado}</option>
                      ))}
                    </SeletorPesquisavel>
                  </td>
                  <td>
                    <SeletorPesquisavel
                      aria-label={`Moeda de ${ativo.ticker}`}
                      value={ativo.moeda}
                      disabled={alterarClasse.isPending}
                      onChange={(e) => {
                        const novaMoeda = e.target.value;
                        if (
                          novaMoeda !== ativo.moeda &&
                          confirmarCorrecaoMoeda(ativo.ticker, ativo.moeda, novaMoeda)
                        ) {
                          alterarClasse.mutate({ id: ativo.id, moeda: novaMoeda, confirmar_correcao_moeda: true });
                        }
                      }}
                    >
                      {["BRL", "USD", "EUR"].map((moeda) => (
                        <option key={moeda} value={moeda}>{moeda}</option>
                      ))}
                    </SeletorPesquisavel>
                  </td>
                  <td>
                    <input
                      key={`${ativo.id}-setor-${ativo.setor ?? ""}`}
                      aria-label={`Setor de ${ativo.ticker}`}
                      defaultValue={ativo.setor ?? ""}
                      maxLength={80}
                      disabled={alterarClasse.isPending}
                      onBlur={(e) => {
                        const setor = e.target.value.trim() || null;
                        if (setor !== ativo.setor) alterarClasse.mutate({ id: ativo.id, setor });
                      }}
                    />
                  </td>
                  <td>
                    <input
                      key={`${ativo.id}-subsetor-${ativo.subsetor ?? ""}`}
                      aria-label={`Subsetor de ${ativo.ticker}`}
                      defaultValue={ativo.subsetor ?? ""}
                      maxLength={80}
                      disabled={alterarClasse.isPending}
                      onBlur={(e) => {
                        const subsetor = e.target.value.trim() || null;
                        if (subsetor !== ativo.subsetor) alterarClasse.mutate({ id: ativo.id, subsetor });
                      }}
                    />
                  </td>
                  <td>
                    <SeletorPesquisavel
                      aria-label={`Exposição real de ${ativo.ticker}`}
                      value={ativo.classe_exposicao ?? ""}
                      disabled={alterarClasse.isPending}
                      onChange={(e) => alterarClasse.mutate({ id: ativo.id, classe_exposicao: e.target.value || null })}
                    >
                      <option value="">Mesma da classe</option>
                      {ativo.classe_exposicao && !classes.includes(ativo.classe_exposicao) && (
                        <option value={ativo.classe_exposicao}>{ativo.classe_exposicao}</option>
                      )}
                      {classes.map((classe) => (
                        <option key={classe} value={classe}>{classe}</option>
                      ))}
                    </SeletorPesquisavel>
                  </td>
                  <td>
                    {(ativo.classe_exposicao ?? ativo.classe) === "FII" ? (
                      <SeletorPesquisavel
                        aria-label={`Tipo de FII de ${ativo.ticker}`}
                        value={ativo.tipo_fii ?? ""}
                        disabled={alterarClasse.isPending}
                        onChange={(e) => alterarClasse.mutate({ id: ativo.id, tipo_fii: e.target.value || null })}
                      >
                        <option value="">
                          Automático{ativo.tipo_fii_inferido ? ` (${TIPOS_FII[ativo.tipo_fii_inferido] ?? ativo.tipo_fii_inferido})` : ""}
                        </option>
                        {Object.entries(TIPOS_FII).map(([valor, rotulo]) => (
                          <option key={valor} value={valor}>{rotulo}</option>
                        ))}
                      </SeletorPesquisavel>
                    ) : (
                      <span className="sutil">—</span>
                    )}
                  </td>
                </tr>
                );
              })}
              {!itens.length && (
                <tr>
                  <td colSpan={6}>Nenhum ativo encontrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
