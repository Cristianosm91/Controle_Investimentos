import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { invalidarDerivados } from "../cadastros";
import type { StatusTarefa, Tarefa } from "../tipos";

export const dataHora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

// Ícone + texto (não só cor) para distinguir sucesso, conclusão com falhas de fonte e falha.
const STATUS: Record<StatusTarefa, { icone: string; rotulo: string; etiqueta: string; texto: string }> = {
  ok: { icone: "✓", rotulo: "Concluída", etiqueta: "etiqueta", texto: "sutil" },
  parcial: { icone: "⚠", rotulo: "Concluída com falhas", etiqueta: "etiqueta severidade-aviso", texto: "" },
  falha: { icone: "✕", rotulo: "Falhou", etiqueta: "etiqueta severidade-erro", texto: "negativo" },
};

export const statusDe = (t: Tarefa): StatusTarefa => t.status ?? (t.sucesso ? "ok" : "falha");

const ACAO: Record<string, string> = {
  cotacoes: "Atualizar agora",
  cotahist_diario: "Buscar pendentes",
  cotahist_historico: "Carregar histórico",
  indices_diario: "Atualizar agora",
  historico_complementar: "Carregar histórico",
  cripto: "Atualizar cripto",
  backup: "Fazer backup",
};

function ResultadoTarefa({ tarefa }: { tarefa: Tarefa }) {
  const s = STATUS[statusDe(tarefa)];
  return (
    <>
      <span className={s.etiqueta} style={{ marginLeft: 0 }}>
        <span aria-hidden="true">{s.icone}</span> {s.rotulo}
      </span>
      {tarefa.mensagem && <div className={s.texto || undefined}>{tarefa.mensagem}</div>}
    </>
  );
}

/** Tarefas agendadas; consulta a cada 3 s enquanto alguma executa e a cada minuto no restante. */
export function useTarefas() {
  return useQuery({
    queryKey: ["atualizacoes"],
    queryFn: () => api.get<Tarefa[]>("/atualizacoes"),
    refetchInterval: (q) => (q.state.data?.some((t) => t.em_execucao) ? 3000 : 60_000),
  });
}

/** Dispara uma tarefa e recarrega o status e as telas calculadas. */
export function useDispararTarefa() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (nome: string) => api.post(`/atualizacoes/${nome}`),
    onSettled: () => {
      cliente.invalidateQueries({ queryKey: ["atualizacoes"] });
      invalidarDerivados(cliente);
    },
  });
}

export function PainelAtualizacoes() {
  const { data: tarefas = [], error } = useTarefas();
  const disparar = useDispararTarefa();

  return (
    <>
      <h2>Status das atualizações</h2>
      <p className="sutil">
        Cotações a cada 15 min no pregão (seg–sex, 10h–18h); fechamento oficial da B3 às 21h e 8h. A carga histórica
        baixa um arquivo da B3 por ano desde a primeira operação.
        Cripto tem atualização própria 24h por dia, inclusive fins de semana.
      </p>
      {(error ?? disparar.error) && <div className="erro">{((error ?? disparar.error) as Error).message}</div>}
      <div className="tabela-rolagem">
      <table className="tabela compacta">
        <thead>
          <tr>
            <th>Tarefa</th>
            <th>Última execução</th>
            <th>Resultado</th>
            <th>Próxima</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {tarefas.map((t) => (
            <tr key={t.nome}>
              <td>{t.descricao}</td>
              <td>
                {dataHora(t.fim ?? t.inicio)}
                {t.duracao_s !== null && <div className="sutil">{t.duracao_s} s</div>}
              </td>
              <td className="quebra">
                {t.em_execucao ? (
                  <span className="etiqueta">em execução…</span>
                ) : t.sucesso === null ? (
                  "—"
                ) : (
                  <ResultadoTarefa tarefa={t} />
                )}
              </td>
              <td>{dataHora(t.proxima)}</td>
              <td className="num">
                <button
                  className="secundario"
                  disabled={t.em_execucao || disparar.isPending}
                  onClick={() => disparar.mutate(t.nome)}
                >
                  {ACAO[t.nome] ?? "Executar"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </>
  );
}
