import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, query } from "../../api";
import { useAtivos } from "../../cadastros";
import { cotacaoDesatualizada } from "../../cotacao";
import { data } from "../../formato";
import { useInvestidor } from "../../InvestidorContext";
import type { Posicao } from "../../tipos";

export function idadeCotacao(cotacao: string): string {
  const [ano, mes, dia] = cotacao.slice(0, 10).split("-").map(Number);
  const hoje = new Date();
  const dias = Math.trunc((Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) - Date.UTC(ano, mes - 1, dia)) / 86_400_000);
  return dias === 0 ? "hoje" : dias > 0 ? `há ${dias} dia(s)` : `data futura (${Math.abs(dias)} dia(s))`;
}

/** Posições abertas com cotação automática dos investidores selecionados, separadas por situação da cotação. */
export function useSituacaoCotacoes() {
  const { filtro } = useInvestidor();
  const ativos = useAtivos();
  const posicoes = useQuery({
    queryKey: ["posicoes", filtro, false],
    queryFn: () => api.get<Posicao[]>(`/posicoes${query({ investidores: filtro, agrupar: "ativo", somente_abertas: false })}`),
  });
  const automaticos = new Set((ativos.data ?? []).filter((a) => a.cotacao_automatica).map((a) => a.id));
  const monitoradas = (posicoes.data ?? []).filter((p) => p.quantidade > 0 && automaticos.has(p.ativo_id));
  const ausentes = monitoradas.filter((p) => !p.cotacao_data);
  const defasadas = monitoradas.filter((p) => p.cotacao_data && cotacaoDesatualizada(p.cotacao_data, p.classe));
  const maisRecente = [...monitoradas]
    .filter((p) => p.cotacao_data)
    .sort((a, b) => (b.cotacao_data ?? "").localeCompare(a.cotacao_data ?? ""))[0];
  return {
    ativos,
    posicoes,
    monitoradas,
    ausentes,
    defasadas,
    maisRecente,
    carregando: ativos.isLoading || posicoes.isLoading,
    pronto: ativos.isSuccess && posicoes.isSuccess,
    erro: ativos.error ?? posicoes.error,
  };
}

export function QualidadeCotacoes() {
  const { ativos, posicoes, monitoradas, ausentes, defasadas, maisRecente } = useSituacaoCotacoes();

  return (
    <div className="painel" aria-labelledby="qualidade-cotacoes">
      <h3 id="qualidade-cotacoes">Qualidade das cotações</h3>
      <p className="sutil">
        Status das posições abertas dos investidores selecionados, baseado na origem e data disponíveis.
        A indicação de defasagem não valida feriados nem garante atualização intradiária.
      </p>
      {(ativos.error ?? posicoes.error) && <div className="erro">{(ativos.error ?? posicoes.error)?.message}</div>}
      {(ativos.isLoading || posicoes.isLoading) && <p>Carregando…</p>}
      {ativos.isSuccess && posicoes.isSuccess && (monitoradas.length > 0 ? (
        <>
          <dl className="lista-resumo">
            <div><dt>Sem cotação registrada</dt><dd>{ausentes.length}</dd></div>
            <div><dt>Anterior ao limite atual</dt><dd>{defasadas.length}</dd></div>
            <div>
              <dt>Última data disponível</dt>
              <dd>{maisRecente?.cotacao_data
                ? `${data(maisRecente.cotacao_data)} · ${maisRecente.cotacao_fonte ?? "fonte não informada"} · ${idadeCotacao(maisRecente.cotacao_data)}`
                : "—"}</dd>
            </div>
          </dl>
          <p className="sutil">
            Cotações ausentes ou defasadas podem afetar o patrimônio e a rentabilidade. Em meses sem cotação
            histórica, a série usa o custo. Confira os ativos no <Link to="/portfolio">Portfólio</Link>.
          </p>
        </>
      ) : <p>Não há posições com cotação automática para monitorar.</p>)}
    </div>
  );
}
