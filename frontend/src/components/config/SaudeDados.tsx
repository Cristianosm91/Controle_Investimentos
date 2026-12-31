import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { api, query } from "../../api";
import { data } from "../../formato";
import { useInvestidor } from "../../InvestidorContext";
import type { Backups, Posicao, Verificacao } from "../../tipos";
import { dataHora, statusDe, useDispararTarefa, useTarefas } from "../PainelAtualizacoes";
import { idadeCotacao, useSituacaoCotacoes } from "./QualidadeCotacoes";

type Estado = "ok" | "atencao" | "erro" | "info" | "carregando";

// Ícone + texto: o estado não depende só da cor.
const ESTADOS: Record<Estado, { icone: string; rotulo: string; classe: string }> = {
  ok: { icone: "✓", rotulo: "Em dia", classe: "severidade-ok" },
  atencao: { icone: "⚠", rotulo: "Atenção", classe: "severidade-aviso" },
  erro: { icone: "✕", rotulo: "Erro", classe: "severidade-erro" },
  info: { icone: "ℹ", rotulo: "Informativo", classe: "severidade-info" },
  carregando: { icone: "…", rotulo: "Verificando", classe: "severidade-info" },
};

/** Backup mais antigo que isso (em dias) merece atenção; o automático roda uma vez por dia. */
const BACKUP_DIAS_ATENCAO = 2;
const TICKERS_VISIVEIS = 12;

function diasDesde(iso: string, agora = new Date()): number {
  return Math.floor((agora.getTime() - new Date(iso).getTime()) / 86_400_000);
}

function ListaTickers({ posicoes }: { posicoes: Posicao[] }) {
  const tickers = [...new Set(posicoes.map((p) => p.ticker))].sort();
  return (
    <div className="etiquetas">
      {tickers.slice(0, TICKERS_VISIVEIS).map((t) => (
        <span key={t} className="etiqueta">
          {t}
        </span>
      ))}
      {tickers.length > TICKERS_VISIVEIS && (
        <span className="etiqueta" title={tickers.slice(TICKERS_VISIVEIS).join(", ")}>
          +{tickers.length - TICKERS_VISIVEIS}
        </span>
      )}
    </div>
  );
}

function ItemSaude({
  id,
  titulo,
  estado,
  escopo,
  children,
  acoes,
}: {
  id: string;
  titulo: string;
  estado: Estado;
  escopo: string;
  children: ReactNode;
  acoes?: ReactNode;
}) {
  const e = ESTADOS[estado];
  return (
    <li className={`painel verificacao ${e.classe}`} aria-labelledby={`saude-${id}`} aria-busy={estado === "carregando"}>
      <div className="titulo-linha">
        <h3 id={`saude-${id}`}>
          <span className={`etiqueta ${e.classe}`}>
            <span aria-hidden="true">{e.icone}</span> {e.rotulo}
          </span>{" "}
          {titulo}
        </h3>
        <span className="sutil">{escopo}</span>
      </div>
      {children}
      {acoes && <div className="acoes">{acoes}</div>}
    </li>
  );
}

function Atualizacoes() {
  const { data: tarefas, error, isLoading } = useTarefas();
  const disparar = useDispararTarefa();
  const lista = tarefas ?? [];
  const falhas = lista.filter((t) => !t.em_execucao && t.sucesso !== null && statusDe(t) === "falha");
  const parciais = lista.filter((t) => !t.em_execucao && t.sucesso !== null && statusDe(t) === "parcial");
  const executando = lista.filter((t) => t.em_execucao);
  const nuncaExecutadas = lista.filter((t) => t.sucesso === null && !t.em_execucao);
  const estado: Estado = error
    ? "erro"
    : isLoading
      ? "carregando"
      : falhas.length
        ? "erro"
        : parciais.length
          ? "atencao"
          : lista.length && nuncaExecutadas.length === lista.length
            ? "info"
            : "ok";
  const problemas = [...falhas, ...parciais];

  return (
    <ItemSaude
      id="atualizacoes"
      titulo="Atualizações automáticas"
      estado={estado}
      escopo="Todas as fontes"
      acoes={
        <Link to="/configuracoes?secao=atualizacoes" className="link">
          Ver todas as atualizações →
        </Link>
      }
    >
      {error && <div className="erro">{(error as Error).message}</div>}
      {disparar.error && <div className="erro">{(disparar.error as Error).message}</div>}
      {!error && !isLoading && (
        <p>
          {problemas.length === 0
            ? estado === "info"
              ? "Nenhuma tarefa foi executada ainda nesta sessão do servidor."
              : "Todas as fontes responderam na última execução."
            : `${problemas.length} de ${lista.length} tarefa(s) precisam de atenção.`}
          {executando.length > 0 && ` ${executando.length} em execução agora.`}
        </p>
      )}
      {problemas.length > 0 && (
        <ul className="saude-detalhes">
          {problemas.map((t) => (
            <li key={t.nome}>
              <div>
                <strong>{t.descricao}</strong>{" "}
                <span className="sutil">· {dataHora(t.fim ?? t.inicio)}</span>
                {t.mensagem && <div className={statusDe(t) === "falha" ? "negativo" : undefined}>{t.mensagem}</div>}
              </div>
              <button
                type="button"
                className="secundario"
                disabled={disparar.isPending}
                onClick={() => disparar.mutate(t.nome)}
                aria-label={`Tentar de novo: ${t.descricao}`}
              >
                Tentar de novo
              </button>
            </li>
          ))}
        </ul>
      )}
    </ItemSaude>
  );
}

function Cotacoes() {
  const { monitoradas, ausentes, defasadas, maisRecente, carregando, pronto, erro } = useSituacaoCotacoes();
  const { data: tarefas = [] } = useTarefas();
  const disparar = useDispararTarefa();
  const tarefaCotacoes = tarefas.find((t) => t.nome === "cotacoes");
  const estado: Estado = erro
    ? "erro"
    : carregando || !pronto
      ? "carregando"
      : monitoradas.length === 0
        ? "info"
        : ausentes.length || defasadas.length
          ? "atencao"
          : "ok";

  return (
    <ItemSaude
      id="cotacoes"
      titulo="Cotações das posições abertas"
      estado={estado}
      escopo="Investidores selecionados no topo"
      acoes={
        <>
          {tarefaCotacoes && (ausentes.length > 0 || defasadas.length > 0) && (
            <button
              type="button"
              className="secundario"
              disabled={tarefaCotacoes.em_execucao || disparar.isPending}
              onClick={() => disparar.mutate("cotacoes")}
            >
              {tarefaCotacoes.em_execucao ? "Atualizando…" : "Atualizar cotações"}
            </button>
          )}
          <Link to="/portfolio" className="link">
            Abrir Portfólio →
          </Link>
        </>
      }
    >
      {erro && <div className="erro">{erro.message}</div>}
      {disparar.error && <div className="erro">{(disparar.error as Error).message}</div>}
      {pronto && monitoradas.length === 0 && <p>Não há posições abertas com cotação automática para monitorar.</p>}
      {pronto && monitoradas.length > 0 && (
        <>
          <p>
            {monitoradas.length} ativo(s) monitorado(s) · {ausentes.length} sem cotação · {defasadas.length} com cotação
            anterior ao último pregão esperado.
            {maisRecente?.cotacao_data && (
              <span className="sutil">
                {" "}
                Mais recente: {data(maisRecente.cotacao_data)} ({idadeCotacao(maisRecente.cotacao_data)}).
              </span>
            )}
          </p>
          {ausentes.length > 0 && (
            <>
              <p className="sutil">Sem cotação registrada (o patrimônio usa o custo):</p>
              <ListaTickers posicoes={ausentes} />
            </>
          )}
          {defasadas.length > 0 && (
            <>
              <p className="sutil">Com cotação antiga (feriados da bolsa não são considerados):</p>
              <ListaTickers posicoes={defasadas} />
            </>
          )}
        </>
      )}
    </ItemSaude>
  );
}

function Apontamentos() {
  const { filtro } = useInvestidor();
  const { data: verificacoes = [], error, isLoading } = useQuery({
    queryKey: ["qualidade-dados", filtro],
    queryFn: () => api.get<Verificacao[]>(`/qualidade-dados${query({ investidores: filtro, historico: true })}`),
  });
  const pendentes = verificacoes.filter((v) => v.status === "aberto");
  const erros = pendentes.filter((v) => v.severidade === "erro").length;
  const estado: Estado = error ? "erro" : isLoading ? "carregando" : erros ? "erro" : pendentes.length ? "atencao" : "ok";

  return (
    <ItemSaude
      id="apontamentos"
      titulo="Pendências nos lançamentos"
      estado={estado}
      escopo="Investidores selecionados no topo"
      acoes={
        <Link to="/configuracoes?secao=qualidade" className="link">
          Ver apontamentos →
        </Link>
      }
    >
      {error && <div className="erro">{(error as Error).message}</div>}
      {!error && !isLoading && (
        <p>
          {pendentes.length === 0
            ? "Nenhuma pendência que distorça posição, preço médio, rentabilidade ou IR."
            : `${pendentes.length} apontamento(s) pendente(s)${erros ? `, ${erros} erro(s)` : ""}.`}
        </p>
      )}
      {pendentes.length > 0 && (
        <ul className="saude-detalhes">
          {pendentes.slice(0, 5).map((v) => (
            <li key={v.fingerprint}>{v.titulo}</li>
          ))}
          {pendentes.length > 5 && <li className="sutil">e mais {pendentes.length - 5}…</li>}
        </ul>
      )}
    </ItemSaude>
  );
}

function UltimoBackup() {
  const cliente = useQueryClient();
  const { data: backups, error, isLoading } = useQuery({ queryKey: ["backups"], queryFn: () => api.get<Backups>("/backups") });
  const gerar = useMutation({
    mutationFn: () => api.post("/backups"),
    onSuccess: () => cliente.invalidateQueries({ queryKey: ["backups"] }),
  });
  const ultimo = [...(backups?.itens ?? [])].sort((a, b) => b.criado_em.localeCompare(a.criado_em))[0];
  const dias = ultimo ? diasDesde(ultimo.criado_em) : null;
  const estado: Estado = error
    ? "erro"
    : isLoading || !backups
      ? "carregando"
      : !backups.disponivel
        ? "info"
        : !ultimo || (dias ?? 0) > BACKUP_DIAS_ATENCAO
          ? "atencao"
          : "ok";

  return (
    <ItemSaude
      id="backup"
      titulo="Backup"
      estado={estado}
      escopo="Banco inteiro"
      acoes={
        <>
          {backups?.disponivel && estado === "atencao" && (
            <button type="button" className="secundario" disabled={gerar.isPending} onClick={() => gerar.mutate()}>
              {gerar.isPending ? "Gerando…" : "Fazer backup agora"}
            </button>
          )}
          <Link to="/configuracoes?secao=backup" className="link">
            Abrir Backup →
          </Link>
        </>
      }
    >
      {error && <div className="erro">{(error as Error).message}</div>}
      {gerar.error && <div className="erro">{(gerar.error as Error).message}</div>}
      {backups && !backups.disponivel && <p>{backups.motivo ?? "Backup local indisponível para este banco."}</p>}
      {backups?.disponivel && (
        <p>
          {ultimo
            ? `Último backup em ${dataHora(ultimo.criado_em)} (${dias === 0 ? "hoje" : dias === 1 ? "há 1 dia" : `há ${dias} dias`}). ${backups.itens.length} arquivo(s) disponível(is).`
            : "Nenhum backup encontrado. O backup automático roda uma vez por dia; faça um agora para proteger os dados."}
        </p>
      )}
    </ItemSaude>
  );
}

export function SaudeDados() {
  return (
    <>
      <h2>Saúde dos dados</h2>
      <p className="sutil">
        Visão rápida do que pode deixar os números desatualizados ou imprecisos: fontes externas, cotações, pendências nos
        lançamentos e backup. Cada item indica onde corrigir.
      </p>
      <ul className="saude-lista">
        <Atualizacoes />
        <Cotacoes />
        <Apontamentos />
        <UltimoBackup />
      </ul>
    </>
  );
}
