import { useState, type MouseEvent } from "react";
import { moeda, percentual } from "../formato";
import { explicarLetras } from "../metodologias";
import type { MetodologiaAlocacao, Posicao } from "../tipos";
import { Dica, useDica } from "./Dica";
import { AjudaIndicador } from "./AjudaIndicador";

export type Dimensao = "classe" | "exposicao" | "tipo_fii" | "setor" | "ticker" | "estrategia" | "book" | "carteira" | "moeda";

export const ROTULO_DIMENSAO: Record<Dimensao, string> = {
  classe: "Classe",
  exposicao: "Exposição real",
  tipo_fii: "Tipo de FII",
  setor: "Setor",
  ticker: "Ativo",
  estrategia: "Estratégia",
  book: "Book",
  carteira: "Carteira",
  moeda: "Moeda",
};

export const TIPOS_FII: Record<string, string> = {
  TIJOLO: "Tijolo",
  PAPEL: "Papel",
  HIBRIDO: "Híbrido",
  FOF: "Fundo de fundos",
  DESENVOLVIMENTO: "Desenvolvimento",
};

const SEM_VALOR: Record<Exclude<Dimensao, "classe" | "ticker" | "moeda" | "exposicao" | "tipo_fii">, string> = {
  setor: "Sem setor",
  estrategia: "Sem estratégia",
  book: "Sem book",
  carteira: "Sem carteira",
};

const ehFii = (p: Posicao) => (p.classe_exposicao ?? p.classe) === "FII";

export const chaveGrupo = (p: Posicao, d: Dimensao): string => {
  if (d === "exposicao") return p.classe_exposicao ?? p.classe;
  if (d === "tipo_fii") return p.tipo_fii ? TIPOS_FII[p.tipo_fii] ?? p.tipo_fii : ehFii(p) ? "FII sem tipo" : "Não é FII";
  if (d === "moeda" && p.classe === "CRIPTO") return "Cripto";
  return d === "classe" || d === "ticker" || d === "moeda" ? p[d] : p[d] ?? SEM_VALOR[d];
};

/** Valor de mercado; sem cotação, usa o custo para não sumir da exposição. */
export const valorExposicao = (p: Posicao) => p.valor_mercado ?? p.custo;

export function somarPor(posicoes: Posicao[], d: Dimensao): [string, number][] {
  const mapa = new Map<string, number>();
  for (const p of posicoes) mapa.set(chaveGrupo(p, d), (mapa.get(chaveGrupo(p, d)) ?? 0) + valorExposicao(p));
  return [...mapa].sort((a, b) => b[1] - a[1]);
}

const LIMITE = 10;
const CORES_EXPOSICAO = [
  "var(--chart-series-1)",
  "var(--chart-series-2)",
  "var(--chart-series-3)",
  "var(--chart-series-4)",
  "var(--chart-series-5)",
  "var(--chart-series-6)",
  "var(--chart-series-7)",
];

function Barras({ titulo, itens, total, ajuda, metas }: {
  titulo: string;
  itens: [string, number][];
  total: number;
  ajuda?: string;
  metas?: Map<string, number | null>;
}) {
  const [expandido, setExpandido] = useState(false);
  const [foco, setFoco] = useState<[string, number] | null>(null);
  const dica = useDica();
  const ocultos = itens.length - LIMITE;
  const visiveis = expandido || ocultos <= 0 ? itens : itens.slice(0, LIMITE);
  const resto = expandido ? 0 : itens.slice(LIMITE).reduce((s, [, v]) => s + v, 0);
  const maior = Math.max(...visiveis.map(([, v]) => v), resto, 1);
  const sair = () => {
    setFoco(null);
    dica.esconder();
  };

  const linha = (rotulo: string, valor: number, aoClicar?: () => void, rotuloDica = rotulo) => (
    <div
      key={rotulo}
      className={`barra-linha${metas ? " com-meta" : ""}${aoClicar ? " clicavel" : ""}`}
      onMouseMove={(e) => {
        setFoco([rotuloDica, valor]);
        dica.mover(e);
      }}
      onMouseLeave={sair}
      onClick={aoClicar}
      onKeyDown={
        aoClicar
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                aoClicar();
              }
            }
          : undefined
      }
      role={aoClicar ? "button" : undefined}
      tabIndex={aoClicar ? 0 : undefined}
      aria-expanded={aoClicar ? expandido : undefined}
    >
      <div className="barra-rotulo">{rotulo}</div>
      <div className="barra-trilho">
        <div className="barra" style={{ width: `${(Math.max(valor, 0) / maior) * 100}%` }} />
      </div>
      <div className="barra-valor"><span className="visualmente-oculto">Atual: </span>{percentual(total ? valor / total : null)}</div>
      {metas && <div className="barra-valor"><span className="visualmente-oculto">Meta: </span>{percentual(metas.get(rotulo) ?? null)}</div>}
    </div>
  );

  return (
    <div className="card exposicao">
      <span>{titulo} <AjudaIndicador titulo={titulo} texto={ajuda ?? (titulo === "Exposição por corretora"
        ? "Valor atribuído a cada corretora dividido pelo total atribuído às corretoras exibidas."
        : "Soma do valor de mercado das posições do grupo dividida pelo total das posições. Quando falta cotação, usa o custo da posição.")} /></span>
      {metas && (
        <div className="barra-linha com-meta barra-cabecalho" aria-hidden="true">
          <span>Categoria</span><span /><span className="barra-valor">Atual</span><span className="barra-valor">Meta</span>
        </div>
      )}
      {visiveis.map(([rotulo, valor]) => linha(rotulo, valor))}
      {resto > 0 && linha(`Outros (${ocultos}) ▸`, resto, () => setExpandido(true), `Outros (${ocultos})`)}
      {expandido && ocultos > 0 && (
        <button type="button" className="link exposicao-recolher" onClick={() => setExpandido(false)}>
          Mostrar menos ▴
        </button>
      )}
      {foco && (
        <Dica posicao={dica.posicao}>
          <div className="dica-titulo">{foco[0]}</div>
          <strong>{moeda(foco[1])}</strong> · {percentual(total ? foco[1] / total : null)}
        </Dica>
      )}
    </div>
  );
}

export function Exposicao({ posicoes, corretoras, metodologias }: {
  posicoes: Posicao[];
  corretoras?: [string, number][];
  metodologias?: MetodologiaAlocacao[];
}) {
  const [dimensaoSelecionada, setDimensaoSelecionada] = useState<Dimensao | "corretora">("book");
  const [expandido, setExpandido] = useState(false);
  const [foco, setFoco] = useState<[string, number] | null>(null);
  const dica = useDica();
  const total = posicoes.reduce((s, p) => s + valorExposicao(p), 0);
  const fiis = posicoes.filter(ehFii);
  const totalFiis = fiis.reduce((s, p) => s + valorExposicao(p), 0);
  const temExposicaoReal = posicoes.some((p) => p.classe_exposicao);
  const opcoes: { id: Dimensao | "corretora"; rotulo: string; itens: [string, number][]; total: number }[] = [
    { id: "book", rotulo: "Book", itens: somarPor(posicoes, "book"), total },
    { id: "classe", rotulo: "Classe", itens: somarPor(posicoes, "classe"), total },
    { id: "setor", rotulo: "Setor", itens: somarPor(posicoes, "setor"), total },
    { id: "moeda", rotulo: "Moeda", itens: somarPor(posicoes, "moeda"), total },
    { id: "ticker", rotulo: "Ativo", itens: somarPor(posicoes, "ticker"), total },
    ...(corretoras?.length
      ? [{ id: "corretora" as const, rotulo: "Corretora", itens: corretoras, total: corretoras.reduce((s, [, v]) => s + v, 0) }]
      : []),
    ...(temExposicaoReal
      ? [{ id: "exposicao" as const, rotulo: "Exposição real", itens: somarPor(posicoes, "exposicao"), total }]
      : []),
    ...(fiis.length
      ? [{ id: "tipo_fii" as const, rotulo: "Tipo de FII", itens: somarPor(fiis, "tipo_fii"), total: totalFiis }]
      : []),
  ];
  const opcaoAtual = opcoes.find((opcao) => opcao.id === dimensaoSelecionada) ?? opcoes[0];
  const ocultos = opcaoAtual.itens.length - LIMITE;
  const visiveis = expandido || ocultos <= 0 ? opcaoAtual.itens : opcaoAtual.itens.slice(0, LIMITE);
  const resto = expandido ? 0 : opcaoAtual.itens.slice(LIMITE).reduce((s, [, v]) => s + v, 0);
  const totalPositivo = opcaoAtual.itens.reduce((s, [, v]) => s + Math.max(v, 0), 0);
  const ajudaExposicao = opcaoAtual.id === "moeda"
    ? "Agrupa pela moeda de cotação; criptomoedas aparecem juntas como Cripto para evitar uma linha por token."
    : opcaoAtual.id === "corretora"
      ? "Valor atribuído a cada corretora dividido pelo total atribuído às corretoras exibidas."
      : "Soma do valor de mercado das posições do grupo dividida pelo total das posições. Quando falta cotação, usa o custo da posição.";
  const sair = () => {
    setFoco(null);
    dica.esconder();
  };
  const mostrarFoco = (e: MouseEvent<HTMLElement>, rotulo: string, valor: number) => {
    setFoco([rotulo, valor]);
    dica.mover(e);
  };

  return (
    <div className={`exposicoes${metodologias?.length ? " com-metodologias" : ""}`}>
      <div className="card exposicao exposicao-principal">
        <span>Exposição</span>
        <div className="abas sem-borda exposicao-abas" role="group" aria-label="Dimensão da exposição">
          {opcoes.map((opcao) => (
            <button
              key={opcao.id}
              type="button"
              className={opcao.id === opcaoAtual.id ? "aba ativa" : "aba"}
              aria-pressed={opcao.id === opcaoAtual.id}
              onClick={() => {
                setDimensaoSelecionada(opcao.id);
                setExpandido(false);
                sair();
              }}
            >
              {opcao.rotulo}
            </button>
          ))}
        </div>
        <span className="exposicao-subtitulo">
          Exposição por {opcaoAtual.rotulo.toLowerCase()}{" "}
          <AjudaIndicador titulo={`Exposição por ${opcaoAtual.rotulo.toLowerCase()}`} texto={ajudaExposicao} />
        </span>
        <div className="exposicao-segmentos" aria-hidden="true">
          {opcaoAtual.itens.map(([rotulo, valor], indice) => (
            <span
              key={rotulo}
              style={{
                width: `${totalPositivo ? Math.max(valor, 0) / totalPositivo * 100 : 0}%`,
                background: CORES_EXPOSICAO[indice % CORES_EXPOSICAO.length],
              }}
            />
          ))}
        </div>
        <div className="exposicao-lista">
          {visiveis.map(([rotulo, valor], indice) => (
            <div
              key={rotulo}
              className="exposicao-linha"
              onMouseMove={(e) => mostrarFoco(e, rotulo, valor)}
              onMouseLeave={sair}
            >
              <span className="exposicao-cor" style={{ background: CORES_EXPOSICAO[indice % CORES_EXPOSICAO.length] }} aria-hidden="true" />
              <span className="barra-rotulo">{rotulo}</span>
              <span className="barra-valor">{percentual(opcaoAtual.total ? valor / opcaoAtual.total : null)}</span>
            </div>
          ))}
          {resto > 0 && (
            <button
              type="button"
              className="exposicao-linha exposicao-outros"
              onClick={() => setExpandido(true)}
              onMouseMove={(e) => mostrarFoco(e, `Outros (${ocultos})`, resto)}
              onMouseLeave={sair}
            >
              <span className="exposicao-cor" style={{ background: CORES_EXPOSICAO[LIMITE % CORES_EXPOSICAO.length] }} aria-hidden="true" />
              <span className="barra-rotulo">Outros ({ocultos}) ▸</span>
              <span className="barra-valor">{percentual(opcaoAtual.total ? resto / opcaoAtual.total : null)}</span>
            </button>
          )}
          {expandido && ocultos > 0 && (
            <button type="button" className="link exposicao-recolher" onClick={() => setExpandido(false)}>
              Mostrar menos ▴
            </button>
          )}
        </div>
        {foco && (
          <Dica posicao={dica.posicao}>
            <div className="dica-titulo">{foco[0]}</div>
            <strong>{moeda(foco[1])}</strong> · {percentual(opcaoAtual.total ? foco[1] / opcaoAtual.total : null)}
          </Dica>
        )}
      </div>
      {metodologias && metodologias.length > 0 && (
        <div className="exposicao-metodologias">
          {metodologias.map((metodologia) => (
            <Barras
              key={metodologia.nome}
              titulo={`Exposição ${metodologia.nome}`}
              itens={metodologia.categorias.map((categoria) => [categoria.nome, categoria.valor_atual])}
              total={metodologia.total_atual}
              metas={new Map(metodologia.categorias.map((categoria) => [categoria.nome, categoria.peso_alvo ?? null]))}
              ajuda={`${explicarLetras(metodologia.nome)}Atual é a proporção da categoria na carteira; meta é o percentual definido para o investidor. Usa o custo quando falta cotação e inclui o saldo de caixa conforme a configuração do Portfólio, exceto ao filtrar classes.`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
