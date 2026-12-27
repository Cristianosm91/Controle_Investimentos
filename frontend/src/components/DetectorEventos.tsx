import { useState } from "react";
import { api } from "../api";
import { data as formatarData, moeda, numero } from "../formato";

interface CandidatoEvento {
  ativo_id: number;
  ticker: string;
  mercado: string | null;
  data: string;
  tipo: "desdobramento" | "grupamento";
  fator: number;
  fonte: "cotahist" | "yahoo";
  detalhe: string;
}

interface RespostaDeteccao {
  fonte: string;
  falhas: string[];
  candidatos: CandidatoEvento[];
}

interface PreviewEvento {
  ativo_id: number;
  ticker: string;
  data: string;
  tipo: string;
  fator: number;
  quantidade_antes: number;
  quantidade_depois: number;
  pm_antes: number;
  pm_depois: number;
}

interface Props {
  investidorId?: string;
}

export function DetectorEventos({ investidorId }: Props) {
  const [fonte, setFonte] = useState<"cotahist" | "yahoo">("cotahist");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resposta, setResposta] = useState<RespostaDeteccao | null>(null);
  const [previa, setPrevia] = useState<PreviewEvento | null>(null);
  const [carregandoPrevia, setCarregandoPrevia] = useState<string | null>(null);

  const verificar = async () => {
    setCarregando(true);
    setErro(null);
    setPrevia(null);
    try {
      const params = new URLSearchParams({ fonte });
      if (investidorId) params.set("investidores", investidorId);
      const dados = await api.get<RespostaDeteccao>(`/eventos/detectar?${params.toString()}`);
      setResposta(dados);
    } catch (falha) {
      setErro((falha as Error).message);
    } finally {
      setCarregando(false);
    }
  };

  const verPrevia = async (c: CandidatoEvento) => {
    if (!investidorId) {
      setErro("Selecione um investidor acima para visualizar a prévia de quantidade e PM.");
      return;
    }
    const chave = `${c.ativo_id}-${c.data}`;
    setCarregandoPrevia(chave);
    setErro(null);
    try {
      const params = new URLSearchParams({
        investidor_id: investidorId,
        ativo_id: String(c.ativo_id),
        tipo: c.tipo,
        data: c.data,
        fator: String(c.fator),
      });
      const dados = await api.get<PreviewEvento>(`/eventos/preview?${params.toString()}`);
      setPrevia(dados);
    } catch (falha) {
      setErro((falha as Error).message);
    } finally {
      setCarregandoPrevia(null);
    }
  };

  return (
    <div style={{ marginTop: "2rem" }}>
      <h2>Eventos corporativos (detecção assistida)</h2>
      <p className="sutil">
        Identifica possíveis desdobramentos e grupamentos usando o histórico local (COTAHIST) ou o Yahoo Finance.
        Somente leitura: nenhum lançamento é alterado automaticamente.
      </p>

      <div className="formulario simulador" style={{ alignItems: "end" }}>
        <label>
          Fonte de verificação
          <select value={fonte} onChange={(e) => setFonte(e.target.value as "cotahist" | "yahoo")}>
            <option value="cotahist">COTAHIST (local, offline)</option>
            <option value="yahoo">Yahoo Finance (online, gratuito)</option>
          </select>
        </label>
        <button type="button" onClick={verificar} disabled={carregando}>
          {carregando ? "Verificando…" : "Verificar eventos"}
        </button>
      </div>

      {erro && <div className="erro">{erro}</div>}

      {resposta && resposta.falhas.length > 0 && (
        <div className="aviso">Aviso da fonte: {resposta.falhas.join(" · ")}</div>
      )}

      {resposta && resposta.candidatos.length === 0 && (
        <p className="sutil" style={{ marginTop: "0.75rem" }}>
          Nenhum possível desdobramento ou grupamento pendente encontrado ({resposta.fonte}).
        </p>
      )}

      {resposta && resposta.candidatos.length > 0 && (
        <div className="tabela-wrap" style={{ marginTop: "1rem" }}>
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Ativo</th>
                <th scope="col">Data</th>
                <th scope="col">Tipo</th>
                <th scope="col" className="num">Fator</th>
                <th scope="col">Fonte</th>
                <th scope="col">Detalhe</th>
                <th scope="col">Ação</th>
              </tr>
            </thead>
            <tbody>
              {resposta.candidatos.map((c) => {
                const chave = `${c.ativo_id}-${c.data}`;
                return (
                  <tr key={chave}>
                    <td>{c.ticker}</td>
                    <td>{formatarData(c.data)}</td>
                    <td>{c.tipo === "desdobramento" ? "Desdobramento" : "Grupamento"}</td>
                    <td className="num">{numero(c.fator, 2)}</td>
                    <td>{c.fonte}</td>
                    <td>{c.detalhe}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => verPrevia(c)}
                        disabled={carregandoPrevia === chave}
                      >
                        {carregandoPrevia === chave ? "Calculando…" : "Ver prévia"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {previa && (
        <div className="cartao" style={{ marginTop: "1rem" }}>
          <h3>
            Prévia: {previa.ticker} · {previa.tipo === "desdobramento" ? "Desdobramento" : "Grupamento"} em{" "}
            {formatarData(previa.data)} (fator {numero(previa.fator, 2)})
          </h3>
          <p className="sutil">
            Quantidade: <strong>{numero(previa.quantidade_antes, 4)}</strong> →{" "}
            <strong>{numero(previa.quantidade_depois, 4)}</strong>
            {" · "}
            PM: <strong>{moeda(previa.pm_antes)}</strong> → <strong>{moeda(previa.pm_depois)}</strong>
          </p>
        </div>
      )}
    </div>
  );
}
