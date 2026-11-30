import { useEffect } from "react";

// O Portfólio mantém os quadros sempre do mesmo tamanho (layout aprovado, coberto por portfolio-cards.spec.ts).
const SELETOR_GRADE = ".cards:not(.cards-portfolio)";
const MARCA = "gradeResto";

function itensVisiveis(grade: HTMLElement): HTMLElement[] {
  return [...grade.children].filter(
    (filho): filho is HTMLElement => filho instanceof HTMLElement && filho.getClientRects().length > 0,
  );
}

/** Faz o último card ocupar as colunas que sobram na última linha da grade, sem mudar ordem nem conteúdo. */
export function ajustarGrade(grade: HTMLElement): void {
  for (const filho of grade.children) {
    if (filho instanceof HTMLElement && filho.dataset[MARCA] !== undefined) {
      filho.style.removeProperty("grid-column-end");
      delete filho.dataset[MARCA];
    }
  }
  const estilo = getComputedStyle(grade);
  if (!estilo.display.includes("grid")) return;
  const itens = itensVisiveis(grade);
  const ultimo = itens[itens.length - 1];
  if (!ultimo) return;

  const trilhas = estilo.gridTemplateColumns.split(" ").map((t) => Number.parseFloat(t)).filter((t) => t > 0);
  if (trilhas.length < 2) return;
  const espaco = Number.parseFloat(estilo.columnGap) || 0;
  const inicioConteudo = grade.getBoundingClientRect().left + grade.clientLeft + (Number.parseFloat(estilo.paddingLeft) || 0);
  const deslocamento = ultimo.getBoundingClientRect().left - inicioConteudo;

  let coluna = 0;
  let borda = 0;
  while (coluna < trilhas.length - 1 && deslocamento >= borda + trilhas[coluna] + espaco / 2) {
    borda += trilhas[coluna] + espaco;
    coluna += 1;
  }
  const resto = trilhas.length - coluna;
  if (resto > 1) {
    ultimo.style.setProperty("grid-column-end", `span ${resto}`);
    ultimo.dataset[MARCA] = "";
  }
}

/** Mantém todas as grades de cards da aplicação (inclusive em modais) ajustadas ao redimensionar e ao renderizar. */
export function useGradeCards(): void {
  useEffect(() => {
    let quadro = 0;
    const observadas = new Set<HTMLElement>();
    const tamanho = new ResizeObserver(() => agendar());

    function ajustarTodas() {
      quadro = 0;
      const atuais = new Set(document.querySelectorAll<HTMLElement>(SELETOR_GRADE));
      for (const grade of observadas) {
        if (!atuais.has(grade)) {
          tamanho.unobserve(grade);
          observadas.delete(grade);
        }
      }
      for (const grade of atuais) {
        if (!observadas.has(grade)) {
          observadas.add(grade);
          tamanho.observe(grade);
        }
        ajustarGrade(grade);
      }
    }

    function agendar() {
      if (!quadro) quadro = requestAnimationFrame(ajustarTodas);
    }

    const mutacoes = new MutationObserver(agendar);
    mutacoes.observe(document.body, { childList: true, subtree: true });
    agendar();
    return () => {
      if (quadro) cancelAnimationFrame(quadro);
      mutacoes.disconnect();
      tamanho.disconnect();
    };
  }, []);
}
