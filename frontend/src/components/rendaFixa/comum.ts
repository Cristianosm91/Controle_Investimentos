import { useInvestidor } from "../../InvestidorContext";

export const hoje = () => new Date().toLocaleDateString("sv-SE");
export const dataValida = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso);
/** Tesouro Direto negocia frações de 0,01 título: arredonda para baixo, como a corretora. */
export const fracaoTesouro = (valor: number, pu: number) => Math.floor((valor / pu) * 100 + 1e-9) / 100;

/** Investidor sugerido: o único selecionado no filtro ou o único ativo. */
export function useInvestidorPadrao(): string {
  const { selecionados, investidores } = useInvestidor();
  if (selecionados.length === 1) return String(selecionados[0]);
  const ativos = investidores.filter((i) => i.ativo);
  return ativos.length === 1 ? String(ativos[0].id) : "";
}
