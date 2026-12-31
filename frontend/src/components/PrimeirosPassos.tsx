import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, query } from "../api";
import { useAtivos, useEstrategias } from "../cadastros";
import type { Backups, Investidor, Posicao } from "../tipos";

const CHAVE_OCULTO = "investhub:primeiros-passos:oculto";

interface Etapa {
  id: string;
  titulo: string;
  descricao: string;
  feita: boolean;
  opcional?: boolean;
  destino: string;
  acao: string;
}

function lerOculto(): boolean {
  try {
    return localStorage.getItem(CHAVE_OCULTO) === "true";
  } catch {
    return false;
  }
}

/**
 * Progresso da configuração inicial, sempre com todos os investidores (independe do seletor do topo).
 * O guia aparece enquanto alguma etapa obrigatória estiver pendente e o usuário não o ocultar.
 */
export function usePrimeirosPassos() {
  // Mesma consulta do ProvedorInvestidor (cache compartilhado), mas com o estado de carregamento.
  const investidoresQuery = useQuery({ queryKey: ["investidores"], queryFn: () => api.get<Investidor[]>("/investidores") });
  const investidores = investidoresQuery.data ?? [];
  const ativos = useAtivos();
  const estrategias = useEstrategias();
  const posicoes = useQuery({
    queryKey: ["posicoes", undefined, false],
    queryFn: () => api.get<Posicao[]>(`/posicoes${query({ agrupar: "ativo", somente_abertas: false })}`),
  });
  const backups = useQuery({ queryKey: ["backups"], queryFn: () => api.get<Backups>("/backups") });
  const [oculto, setOculto] = useState(lerOculto);

  const automaticos = new Set((ativos.data ?? []).filter((a) => a.cotacao_automatica).map((a) => a.id));
  const lista = posicoes.data ?? [];
  const abertasAutomaticas = lista.filter((p) => p.quantidade > 0 && automaticos.has(p.ativo_id));
  const semCotacao = abertasAutomaticas.filter((p) => !p.cotacao_data).length;

  const etapas: Etapa[] = [
    {
      id: "investidor",
      titulo: "Cadastre um investidor",
      descricao: "Cada pessoa tem posições, preço médio e IR próprios. Grupos (ex.: Família) somam patrimônios.",
      feita: investidores.some((i) => i.ativo),
      destino: "/configuracoes?secao=investidores",
      acao: "Cadastrar investidor",
    },
    {
      id: "historico",
      titulo: "Traga o histórico",
      descricao: "Lance operações ou importe os extratos da B3 (Negociação, Movimentação, Proventos). A prévia evita duplicidades.",
      feita: lista.length > 0,
      destino: "/operacoes",
      acao: "Ir para Operações",
    },
    {
      id: "cotacoes",
      titulo: "Carregue as cotações",
      descricao:
        semCotacao > 0
          ? `${semCotacao} ativo(s) ainda sem cotação: o patrimônio usa o custo. Confira as atualizações e tente de novo.`
          : "Após importar, o app baixa o histórico da B3, câmbio e índices. Acompanhe pela saúde dos dados.",
      feita: lista.length > 0 && semCotacao === 0,
      destino: "/configuracoes?secao=saude",
      acao: "Ver saúde dos dados",
    },
    {
      id: "carteira",
      titulo: "Organize a carteira",
      descricao: "Defina estratégias, books e pesos-alvo para usar a Alocação e o simulador de aporte.",
      feita: (estrategias.data ?? []).length > 0,
      opcional: true,
      destino: "/configuracoes?secao=estrategias",
      acao: "Definir estratégias",
    },
    {
      id: "backup",
      titulo: "Proteja os dados",
      descricao: "O backup automático é diário; gere um manual após a carga inicial e, se quiser, configure uma cópia externa.",
      feita: backups.data ? !backups.data.disponivel || backups.data.itens.length > 0 : false,
      opcional: true,
      destino: "/configuracoes?secao=backup",
      acao: "Abrir Backup",
    },
  ];

  const carregado =
    investidoresQuery.isSuccess && ativos.isSuccess && posicoes.isSuccess && estrategias.isSuccess && !backups.isLoading;
  const obrigatoriasPendentes = etapas.some((e) => !e.opcional && !e.feita);
  const ocultar = () => {
    setOculto(true);
    try {
      localStorage.setItem(CHAVE_OCULTO, "true");
    } catch {
      // Sem armazenamento local: oculta só nesta sessão.
    }
  };

  return { etapas, visivel: carregado && obrigatoriasPendentes && !oculto, ocultar };
}

export function PrimeirosPassos({ guia }: { guia: ReturnType<typeof usePrimeirosPassos> }) {
  const { etapas, ocultar } = guia;
  const feitas = etapas.filter((e) => e.feita).length;
  const atual = etapas.find((e) => !e.feita);

  return (
    <section className="painel" aria-labelledby="primeiros-passos">
      <div className="titulo-linha">
        <h2 id="primeiros-passos">Comece por aqui</h2>
        <button type="button" className="link" onClick={ocultar}>
          Ocultar guia
        </button>
      </div>
      <div className="passos-progresso">
        <progress max={etapas.length} value={feitas} aria-labelledby="passos-contagem" />
        <span id="passos-contagem">
          {feitas} de {etapas.length} etapas concluídas
        </span>
      </div>
      <ol className="passos-lista">
        {etapas.map((e, indice) => {
          const ehAtual = e === atual;
          return (
            <li
              key={e.id}
              className={e.feita ? "passo-feito" : ehAtual ? "passo-atual" : undefined}
              aria-current={ehAtual ? "step" : undefined}
            >
              <span className="passo-marcador" aria-hidden="true">
                {e.feita ? "✓" : indice + 1}
              </span>
              <div className="passo-texto">
                <strong>{e.titulo}</strong>
                {e.opcional && <span className="sutil"> (opcional)</span>}
                {!e.feita && <span className="visualmente-oculto"> — pendente</span>}
                {!e.feita && <p className="sutil">{e.descricao}</p>}
              </div>
              {e.feita ? (
                <span className="sutil">Concluída</span>
              ) : (
                <Link to={e.destino} className={ehAtual ? "botao botao-primario" : "botao secundario"}>
                  {e.acao}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
