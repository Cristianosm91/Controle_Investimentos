import { useQuery } from "@tanstack/react-query";
import { api, query } from "../api";
import { useDominio } from "../cadastros";
import { data, moeda, numero } from "../formato";
import { useInvestidor } from "../InvestidorContext";
import type { MemoriaPrecoMedio as TMemoria, PassoPrecoMedio } from "../tipos";
import { Modal } from "./Modal";

const sinal = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "");
const absoluto = (v: number) => Math.abs(v);

function Descricao({ passo, moedaAtivo, eventos }: { passo: PassoPrecoMedio; moedaAtivo: string; eventos: Record<string, string> }) {
  const preco = moeda(passo.preco, moedaAtivo);
  const cambio = moedaAtivo !== "BRL" && passo.cambio !== 1 ? ` · câmbio ${numero(passo.cambio, 4)}` : "";
  const textos: Record<string, string> = {
    C: `Compra a ${preco}${cambio}`,
    V: `Venda a ${preco}${cambio}`,
    BONIFICACAO: passo.preco ? `Bonificação (custo atribuído de ${preco} por cota)` : "Bonificação",
    TRANSFERENCIA: passo.quantidade >= 0 ? "Transferência ou troca de ticker (entrada pelo custo)" : "Transferência ou troca de ticker (saída)",
    AMORTIZACAO: "Amortização (devolve capital e reduz o custo)",
    R_CAP: "Restituição de capital (reduz o custo)",
    VENDA_SUBSCRICAO: `Venda de direito de subscrição a ${preco} (não altera a posição)`,
  };
  return (
    <>
      {textos[passo.evento] ?? eventos[passo.evento] ?? passo.evento}
      {passo.daytrade && <span className="etiqueta">day trade: não altera a posição</span>}
    </>
  );
}

/** "Como chegamos no preço médio": a posição depois de cada operação, pelo mesmo cálculo do Portfólio. */
export function MemoriaPrecoMedio({
  ativoId,
  ticker,
  investidorId,
  aoFechar,
}: {
  ativoId: number;
  ticker: string;
  investidorId?: number | null;
  aoFechar: () => void;
}) {
  const { filtro, investidores } = useInvestidor();
  const { data: dominio } = useDominio();
  const { data: memoria, isLoading, error } = useQuery({
    queryKey: ["posicoes", "preco-medio", ativoId, filtro, investidorId ?? null],
    queryFn: () =>
      api.get<TMemoria>(
        `/posicoes/${ativoId}/preco-medio${query({ investidores: filtro, investidor_id: investidorId ?? undefined })}`,
      ),
  });
  const nomes = new Map(investidores.map((i) => [i.id, i.nome]));
  const variosInvestidores = (memoria?.investidores ?? 0) > 1;

  return (
    <Modal titulo={`Como chegamos no preço médio de ${ticker}`} aoFechar={aoFechar} largo>
      {isLoading && <p>Carregando…</p>}
      {error && <div className="erro">{(error as Error).message}</div>}
      {memoria && (
        <>
          <p>
            <strong>
              {memoria.preco_medio === null
                ? "Posição encerrada: sem preço médio atual."
                : `Preço médio de ${moeda(memoria.preco_medio)}: ${moeda(memoria.custo)} de custo ÷ ${numero(memoria.quantidade, 8)} cotas.`}
            </strong>
          </p>
          <p className="sutil">
            O preço médio é o custo total dividido pela quantidade. Compras e eventos mudam o custo ou a quantidade; a venda tira
            cotas pelo preço médio do dia e não muda o preço médio. Valores em reais, convertidos pelo câmbio de cada operação.
            {variosInvestidores && " Com vários investidores, cada venda sai pelo preço médio do próprio investidor e a linha mostra o total."}
          </p>
          <div className="tabela-container memoria-pm" role="region" aria-label={`Passo a passo do preço médio de ${ticker}`} tabIndex={0}>
            <table className="tabela compacta">
              <thead>
                <tr>
                  <th scope="col">Data</th>
                  {variosInvestidores && <th scope="col">Investidor</th>}
                  <th scope="col">O que aconteceu</th>
                  <th scope="col" className="num">Cotas</th>
                  <th scope="col" className="num">Custo</th>
                  <th scope="col" className="num">Cotas depois</th>
                  <th scope="col" className="num">Custo depois</th>
                  <th scope="col" className="num">PM depois</th>
                  <th scope="col" className="num">Lucro realizado</th>
                </tr>
              </thead>
              <tbody>
                {memoria.passos.map((p) => (
                  <tr key={p.operacao_id}>
                    <td>{data(p.data)}</td>
                    {variosInvestidores && <td>{nomes.get(p.investidor_id) ?? p.investidor_id}</td>}
                    <td>
                      <Descricao passo={p} moedaAtivo={memoria.moeda} eventos={dominio?.eventos_operacao ?? {}} />
                    </td>
                    <td className="num">{p.quantidade ? `${sinal(p.quantidade)}${numero(absoluto(p.quantidade), 8)}` : "—"}</td>
                    <td className="num">{Math.abs(p.custo) >= 0.005 ? `${sinal(p.custo)}${moeda(absoluto(p.custo))}` : "—"}</td>
                    <td className="num">{numero(p.quantidade_depois, 8)}</td>
                    <td className="num">{moeda(p.custo_depois)}</td>
                    <td className="num">{moeda(p.preco_medio_depois)}</td>
                    <td className={`num ${p.lucro_realizado > 0 ? "positivo" : p.lucro_realizado < 0 ? "negativo" : ""}`}>
                      {p.lucro_realizado ? moeda(p.lucro_realizado) : "—"}
                    </td>
                  </tr>
                ))}
                {!memoria.passos.length && (
                  <tr>
                    <td colSpan={variosInvestidores ? 9 : 8}>Nenhuma operação registrada para os investidores selecionados.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="sutil">
            Calculado com os lançamentos registrados na aplicação. Confira com as notas de corretagem antes de usar para IR. Não é
            recomendação de investimento.
          </p>
        </>
      )}
    </Modal>
  );
}
