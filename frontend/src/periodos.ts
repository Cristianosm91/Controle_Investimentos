export const PERIODOS = [
  { id: "ano", rotulo: "Anual" },
  { id: "6m", rotulo: "6 meses" },
  { id: "12m", rotulo: "12 meses" },
  { id: "2a", rotulo: "2 anos" },
  { id: "3a", rotulo: "3 anos" },
  { id: "5a", rotulo: "5 anos" },
  { id: "tudo", rotulo: "Desde o início" },
] as const;

export type Periodo = (typeof PERIODOS)[number]["id"];

function iso(dia: Date): string {
  const mes = String(dia.getMonth() + 1).padStart(2, "0");
  const data = String(dia.getDate()).padStart(2, "0");
  return `${dia.getFullYear()}-${mes}-${data}`;
}

export function intervaloPeriodo(periodo: Periodo, hoje = new Date()): { inicio: string | undefined; fim: string | undefined } {
  if (periodo === "tudo") return { inicio: undefined, fim: undefined };
  if (periodo === "ano") return { inicio: `${hoje.getFullYear()}-01-01`, fim: iso(hoje) };

  const meses = { "6m": 6, "12m": 12, "2a": 24, "3a": 36, "5a": 60 }[periodo];
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - meses + 1, 1);
  return { inicio: iso(inicio), fim: iso(hoje) };
}
