import { SeletorPesquisavel } from "../components/SeletorPesquisavel";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { api, query } from "../api";
import { AjudaIndicador } from "../components/AjudaIndicador";
import { CabecalhoAjuda } from "../components/AjudaTabela";
import { classeSinal, data, moeda, numero, percentual } from "../formato";
import { useInvestidor } from "../InvestidorContext";
import type { Ativo, Book, Carteira, Posicao, StatusAtivo as StatusAtivoTipo } from "../tipos";

type Escopo = "ativo" | "carteira" | "book";
type FiltroResultado = "todos" | "lucro" | "prejuizo";
const LIMITE = 50;

function Sinal({ valor, children }: { valor: number | null; children: React.ReactNode }) {
  return <span className={classeSinal(valor)}>{children}</span>;
}

export function StatusAtivo() {
  const { filtro, investidores } = useInvestidor();
  const nomesInvestidores = useMemo(() => new Map(investidores.map((item) => [item.id, item.nome])), [investidores]);
  const [escopo, setEscopo] = useState<Escopo>("ativo");
  const [escopoId, setEscopoId] = useState("");
  const [deslocamento, setDeslocamento] = useState(0);
  const [filtroResultado, setFiltroResultado] = useState<FiltroResultado>("todos");
  const ativos = useQuery({ queryKey: ["ativos"], queryFn: () => api.get<Ativo[]>("/ativos") });
  const carteiras = useQuery({ queryKey: ["carteiras"], queryFn: () => api.get<Carteira[]>("/carteiras") });
  const books = useQuery({ queryKey: ["books"], queryFn: () => api.get<Book[]>("/books") });
  const posicoes = useQuery({
    queryKey: ["status-ativo-posicoes", filtro],
    queryFn: () =>
      api.get<Posicao[]>(
        `/posicoes${query({ investidores: filtro, agrupar: "ativo", somente_abertas: false })}`,
      ),
    enabled: escopo === "ativo",
  });
  const resultadoPorAtivo = useMemo(
    () =>
      new Map(
        (posicoes.data ?? []).map((posicao) => [
          posicao.ativo_id,
          posicao.lucro_aberto === null
            ? null
            : posicao.lucro_aberto + posicao.lucro_realizado + posicao.lucro_daytrade + posicao.proventos + posicao.aluguel,
        ]),
      ),
    [posicoes.data],
  );

  const opcoes = useMemo(() => {
    if (escopo === "ativo")
      return (ativos.data ?? [])
        .filter((item) => {
          if (filtroResultado === "todos") return true;
          const resultado = resultadoPorAtivo.get(item.id);
          return resultado !== undefined && resultado !== null && (filtroResultado === "lucro" ? resultado > 0 : resultado < 0);
        })
        .map((item) => ({ id: item.id, nome: item.ticker }));
    if (escopo === "carteira")
      return (carteiras.data ?? []).map((item) => ({ id: item.id, nome: item.nome }));
    return (books.data ?? []).map((item) => ({ id: item.id, nome: item.nome }));
  }, [ativos.data, books.data, carteiras.data, escopo, filtroResultado, resultadoPorAtivo]);

  useEffect(() => {
    if (!opcoes.length) {
      if (escopoId) {
        setEscopoId("");
        setDeslocamento(0);
      }
      return;
    }
    if (!opcoes.some((item) => String(item.id) === escopoId)) {
      setEscopoId(String(opcoes[0].id));
      setDeslocamento(0);
    }
  }, [escopoId, opcoes]);

  const status = useQuery({
    queryKey: ["status-ativo", escopo, escopoId, filtro, deslocamento],
    queryFn: () =>
      api.get<StatusAtivoTipo>(
        `/status${query({
          escopo,
          id: Number(escopoId),
          investidores: filtro,
          limite: LIMITE,
          deslocamento,
        })}`,
      ),
    enabled: Boolean(escopoId),
  });
  const erro = ativos.error ?? carteiras.error ?? books.error ?? (escopo === "ativo" ? posicoes.error : null) ?? status.error;
  const totalPaginas = Math.ceil((status.data?.total_eventos ?? 0) / LIMITE);
  const paginaAtual = Math.floor(deslocamento / LIMITE) + 1;

  return (
    <section className="status-ativo">
      <div className="titulo-linha">
        <h1>Status do ativo</h1>
        <span className="sutil">Visão consolidada, respeitando o filtro de investidores</span>
      </div>

      {erro && <div className="erro">{(erro as Error).message}</div>}

      <div className="painel status-filtros">
        <label>
          Analisar
          <SeletorPesquisavel
            value={escopo}
            onChange={(evento) => {
              setEscopo(evento.target.value as Escopo);
              setEscopoId("");
              setDeslocamento(0);
            }}
          >
            <option value="ativo">Ativo</option>
            <option value="carteira">Carteira</option>
            <option value="book">Book</option>
          </SeletorPesquisavel>
        </label>
        <label>
          {escopo === "ativo" ? "Ativo" : escopo === "carteira" ? "Carteira" : "Book"}
          <SeletorPesquisavel
            value={escopoId}
            onChange={(evento) => {
              setEscopoId(evento.target.value);
              setDeslocamento(0);
            }}
            disabled={!opcoes.length}
          >
            {!opcoes.length && <option value="">Nenhuma opção cadastrada</option>}
            {opcoes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </SeletorPesquisavel>
        </label>
        {escopo === "ativo" && (
          <div className="status-filtro-resultado">
            <label>
              Resultado
              <SeletorPesquisavel value={filtroResultado} onChange={(evento) => setFiltroResultado(evento.target.value as FiltroResultado)}>
                <option value="todos">Todos</option>
                <option value="lucro">No lucro</option>
                <option value="prejuizo">No prejuízo</option>
              </SeletorPesquisavel>
            </label>
            <AjudaIndicador
              titulo="Resultado total do ativo"
              texto="Soma lucro aberto (valor de mercado menos capital investido), resultados de swing trade e day trade, proventos líquidos e aluguel recebido. Ativos com posição aberta sem cotação disponível só aparecem em Todos."
            />
          </div>
        )}
        {status.data && <span className="sutil">{status.data.ativos} ativo(s) no escopo</span>}
      </div>

      {status.isLoading && <p>Carregando status…</p>}
      {status.data && (
        <>
          <div className="cards">
            <div className="card">
              <span>Investido <AjudaIndicador titulo="Investido no escopo" texto="Valor investido considerado para o ativo, carteira ou book selecionado, respeitando o filtro de investidores." /></span>
              <strong>{moeda(status.data.investido)}</strong>
            </div>
            <div className="card">
              <span>Valor de mercado <AjudaIndicador titulo="Valor de mercado no escopo" texto="Valor de mercado das posições do escopo selecionado, respeitando o filtro de investidores." /></span>
              <strong>{moeda(status.data.mercado)}</strong>
            </div>
            <div className="card">
              <span>Lucro aberto <AjudaIndicador titulo="Lucro aberto no escopo" texto="Valor de mercado menos o investido considerado no escopo." /></span>
              <strong>
                <Sinal valor={status.data.lucro_aberto}>{moeda(status.data.lucro_aberto)}</Sinal>
              </strong>
            </div>
            <div className="card">
              <span>Proventos líquidos · últimos 12 meses <AjudaIndicador titulo="Proventos líquidos do escopo" texto="Proventos líquidos dos últimos 12 meses atribuídos ao escopo. O YoC divide esse valor pelo investido." /></span>
              <strong>{moeda(status.data.proventos_12m)}</strong>
              <small className="sutil">YoC {percentual(status.data.yoc_12m)}</small>
            </div>
            <div className="card">
              <span>Lucro total calculado <AjudaIndicador titulo="Lucro total do escopo" texto="Lucro aberto mais resultados de swing trade e day trade e proventos totais atribuídos ao escopo." /></span>
              <strong>
                <Sinal valor={status.data.lucro_total}>{moeda(status.data.lucro_total)}</Sinal>
              </strong>
            </div>
          </div>

          <div className="painel">
            <h3>Distribuição do resultado</h3>
            <div className="tabela-container status-distribuicao">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Componente</th>
                    <th className="num">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {status.data.distribuicao.map((parte) => (
                    <tr key={parte.categoria}>
                      <td>{parte.rotulo}</td>
                      <td className="num">
                        <Sinal valor={parte.valor}>{moeda(parte.valor)}</Sinal>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="painel">
            <div className="titulo-linha">
              <h3>Linha do tempo</h3>
              <span className="sutil">{numero(status.data.total_eventos, 0)} evento(s)</span>
            </div>
            {status.data.eventos.length ? (
              <>
                <div className="tabela-container">
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>Data</th>
                        <th>Ativo</th>
                        <th>Evento</th>
                        <th>Investidor</th>
                        <th className="num">Quantidade</th>
                        <th className="num">Preço</th>
                        <th className="num"><CabecalhoAjuda titulo="Fluxo líquido" texto="Valor líquido registrado para o evento na linha do tempo." /></th>
                        {escopo === "book" && <th className="num"><CabecalhoAjuda titulo="Participação" texto="Parcela do evento atribuída ao book selecionado no resultado exibido." /></th>}
                      </tr>
                    </thead>
                    <tbody>
                      {status.data.eventos.map((evento) => (
                        <tr key={`${evento.tipo}-${evento.id}`}>
                          <td>{data(evento.data)}</td>
                          <td>{evento.ticker}</td>
                          <td>
                            {evento.rotulo}
                            {evento.daytrade && <div className="sutil">Day trade</div>}
                          </td>
                          <td>{nomesInvestidores.get(evento.investidor_id) ?? `Investidor ${evento.investidor_id}`}</td>
                          <td className="num">{numero(evento.quantidade, 8)}</td>
                          <td className="num">{moeda(evento.preco, evento.moeda)}</td>
                          <td className="num">{moeda(evento.valor_brl)}</td>
                          {escopo === "book" && <td className="num">{percentual(evento.participacao)}</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="paginacao">
                  <button disabled={deslocamento === 0} onClick={() => setDeslocamento(Math.max(0, deslocamento - LIMITE))}>
                    ‹ Anterior
                  </button>
                  <span>
                    Página {paginaAtual} de {totalPaginas || 1}
                  </span>
                  <button
                    disabled={deslocamento + LIMITE >= status.data.total_eventos}
                    onClick={() => setDeslocamento(deslocamento + LIMITE)}
                  >
                    Próxima ›
                  </button>
                </div>
              </>
            ) : (
              <p>Nenhuma operação ou evento encontrado para este escopo e filtro de investidores.</p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
