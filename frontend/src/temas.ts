import { useSyncExternalStore, type CSSProperties } from "react";

export type Modo = "light" | "dark";
export interface Paleta {
  nome: string;
  descricao?: string;
  background: string;
  surface: string;
  sidebar: string;
  text: string;
  accent: string;
  tokens?: Record<`--${string}`, string>;
}

export const themes = {
  light: {
    clareza: {
      nome: "Clareza",
      descricao: "Template claro para leitura prolongada e análise diária.",
      background: "#F7F8FC",
      surface: "#FFFFFF",
      sidebar: "#18213A",
      text: "#202A44",
      accent: "#3F5BD8",
    },
    classicBlue: { nome: "Clássico Blue", background: "#F5F7FB", surface: "#FFFFFF", sidebar: "#10182E", text: "#18243A", accent: "#4263EB" },
    arctic: { nome: "Arctic", background: "#EEF5FB", surface: "#FFFFFF", sidebar: "#173650", text: "#1C364E", accent: "#1686BF" },
    lavender: { nome: "Lavender", background: "#F7F5FC", surface: "#FFFFFF", sidebar: "#29223F", text: "#302846", accent: "#8061CA" },
    silver: { nome: "Silver", background: "#F0F2F5", surface: "#FFFFFF", sidebar: "#242B38", text: "#252D3A", accent: "#536E9D" },
    ivory: { nome: "Ivory", background: "#FAF8F5", surface: "#FFFDFB", sidebar: "#303147", text: "#302E38", accent: "#6A6FBC" },
    originalLight: {
      nome: "Original claro", background: "#F8FAFC", surface: "#FFFFFF", sidebar: "#0F172A", text: "#1E293B", accent: "#2563EB",
      tokens: {
        "--surface-secondary": "#F1F5F9",
        "--table-header": "#F9FAFB",
        "--table-hover": "#F1F5F9",
        "--border-color": "#E2E8F0",
        "--text-secondary": "#64748B",
        "--text-muted": "#94A3B8",
        "--accent-text": "#2563EB",
        "--accent-hover": "#1D4ED8",
        "--accent-subtle": "#EFF6FF",
        "--sidebar-hover": "#172033",
        "--sidebar-selected": "#1E293B",
        "--sidebar-text": "#CBD5E1",
        "--sidebar-accent": "#2563EB",
        "--sidebar-border": "#1F2937",
        "--button-background": "#2563EB",
        "--button-hover": "#1D4ED8",
        "--button-text": "#FFFFFF",
        "--chart-gain": "#7DD3FC",
        "--chart-loss": "#FCA5A5",
        "--chart-series-3": "#0891B2",
        "--chart-series-4": "#D97706",
        "--chart-series-5": "#CA8A04",
        "--chart-series-6": "#EA580C",
        "--chart-series-7": "#475569",
        "--benchmark-ibov": "#F59E0B",
        "--benchmark-ifix": "#8B5CF6",
        "--benchmark-cdi": "#64748B",
        "--benchmark-ipca": "#EF4444",
        "--chart-invested": "#94A3B8",
        "--chart-real": "#7C3AED",
        "--chart-optimistic": "#93C5FD",
        "--chart-pessimistic": "#94A3B8",
        "--chart-target": "#F59E0B",
        "--heatmap-positive": "#15803D",
        "--heatmap-negative": "#B91C1C",
        "--heatmap-strength": "0.45",
        "--heatmap-background": "transparent",
        "--menu-item-texto-hover": "#FFFFFF",
        "--scrollbar-polegar": "#CBD5E1",
        "--scrollbar-polegar-hover": "#94A3B8",
        "--topo-borda-rolagem": "#E5E7EB",
        "--badge-text": "#FFFFFF",
        "--badge-fundo": "#64748B",
        "--badge-fundo-importante": "#B91C1C",
        "--overlay": "rgb(15 23 42 / 45%)",
      },
    },
  },
  dark: {
    noiteMercado: {
      nome: "Noite de mercado",
      descricao: "Template escuro com contraste suave para acompanhar a carteira à noite.",
      background: "#111525",
      surface: "#1A2035",
      sidebar: "#0B0E1A",
      text: "#EDF0FF",
      accent: "#8EA3FF",
    },
    midnight: { nome: "Midnight", background: "#0B1222", surface: "#162035", sidebar: "#080E1C", text: "#EDF2FF", accent: "#6B8DFF" },
    graphite: { nome: "Graphite", background: "#191B20", surface: "#262930", sidebar: "#101217", text: "#F0F2F7", accent: "#B09AF4" },
    deepNavy: { nome: "Deep Navy", background: "#0B1829", surface: "#14263C", sidebar: "#07111E", text: "#E5F1FF", accent: "#52A7E6" },
    obsidian: { nome: "Obsidian", background: "#101116", surface: "#1C1F28", sidebar: "#090A10", text: "#F2F0F7", accent: "#B18DF2" },
    slate: { nome: "Slate", background: "#202631", surface: "#2B3441", sidebar: "#141B25", text: "#EDF2F8", accent: "#8AB4E8" },
    originalDark: {
      nome: "Original escuro", background: "#0D1220", surface: "#151B2B", sidebar: "#0A0E19", text: "#E6E9F2", accent: "#5B8DEF",
      tokens: {
        "--surface-secondary": "#151B2B",
        "--table-header": "#151B2B",
        "--table-hover": "#1C2438",
        "--border-color": "#232C42",
        "--border-strong": "#323D58",
        "--sidebar-border": "#1A2236",
        "--text-secondary": "#9AA3B8",
        "--text-muted": "#6F7A93",
        "--accent-text": "#7AA2F0",
        "--accent-hover": "#4A74C9",
        "--accent-subtle": "#1C2438",
        "--primaria": "#5B8DEF",
        "--sidebar-hover": "#151B2B",
        "--sidebar-selected": "#1C2438",
        "--sidebar-text": "#9AA3B8",
        "--sidebar-accent": "#5B8DEF",
        "--menu-item-texto": "#9CA3AF",
        "--menu-item-texto-hover": "#E5E7EB",
        "--positive": "#4CC38A",
        "--negative": "#D65A62",
        "--positive-bg": "#4CC38A20",
        "--negative-bg": "#D65A6220",
        "--warning": "#E5B455",
        "--warning-bg": "#E5B45520",
        "--button-background": "#3B6FD8",
        "--button-hover": "#4A74C9",
        "--button-text": "#FFFFFF",
        "--chart-primary": "#4A74C9",
        "--chart-secondary": "#8B7FD6",
        "--chart-series-1": "#7E9FD5",
        "--chart-gain": "#70B6CC",
        "--chart-loss": "#D65A62",
        "--chart-series-3": "#70B6CC",
        "--chart-series-4": "#D9A441",
        "--chart-series-5": "#E5B455",
        "--chart-series-6": "#B88C69",
        "--chart-series-7": "#7B8699",
        "--benchmark-ibov": "#F59E0B",
        "--benchmark-ifix": "#8B5CF6",
        "--benchmark-cdi": "#64748B",
        "--benchmark-ipca": "#EF4444",
        "--chart-invested": "#94A3B8",
        "--chart-real": "#7C3AED",
        "--chart-optimistic": "#93C5FD",
        "--chart-pessimistic": "#94A3B8",
        "--chart-target": "#F59E0B",
        "--heatmap-positive": "#15803D",
        "--heatmap-negative": "#B91C1C",
        "--heatmap-strength": "0.45",
        "--heatmap-background": "transparent",
        "--scrollbar-polegar": "#2A3142",
        "--scrollbar-polegar-hover": "#3A4256",
        "--topo-borda-rolagem": "rgb(255 255 255 / 6%)",
        "--versao-texto": "#7D869C",
        "--badge-text": "#FFFFFF",
        "--badge-fundo": "#64748B",
        "--badge-fundo-importante": "#B91C1C",
        "--overlay": "rgb(15 23 42 / 45%)",
      },
    },
  },
} as const satisfies Record<Modo, Record<string, Paleta>>;

export type TemaClaro = keyof typeof themes.light;
export type TemaEscuro = keyof typeof themes.dark;
export interface PreferenciasAparencia {
  lightTheme: TemaClaro;
  darkTheme: TemaEscuro;
  activeMode: Modo;
}

export const CHAVE_APARENCIA = "investhub:aparencia";
const BRANCO = "#FFFFFF";
const PRETO = "#000000";
const ouvintes = new Set<() => void>();
let aviso: string | null = null;

function rgb(cor: string): number[] {
  return [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
}

function misturar(a: string, b: string, proporcao: number): string {
  const destino = rgb(b);
  return `#${rgb(a).map((c, i) => Math.round(c + (destino[i] - c) * proporcao).toString(16).padStart(2, "0")).join("")}`;
}

function luminancia(cor: string): number {
  const canais = rgb(cor).map((c) => c / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return canais[0] * 0.2126 + canais[1] * 0.7152 + canais[2] * 0.0722;
}

function contraste(a: string, b: string): number {
  const valores = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (valores[0] + 0.05) / (valores[1] + 0.05);
}

function legivel(cor: string, fundo: string, destino: string): string {
  for (let i = 0; i <= 100; i++) {
    const candidato = misturar(cor, destino, i / 100);
    if (contraste(candidato, fundo) >= 4.5) return candidato;
  }
  return destino;
}

export function estiloTema(paleta: Paleta, modo: Modo): CSSProperties & Record<`--${string}`, string> {
  const escuro = modo === "dark";
  const secundaria = misturar(paleta.surface, paleta.text, escuro ? 0.06 : 0.04);
  const hover = misturar(paleta.surface, paleta.text, escuro ? 0.1 : 0.07);
  const accentSubtle = misturar(paleta.surface, paleta.accent, escuro ? 0.12 : 0.06);
  const fundoTexto = [paleta.background, paleta.surface, secundaria, hover, accentSubtle]
    .sort((a, b) => escuro ? luminancia(b) - luminancia(a) : luminancia(a) - luminancia(b))[0];
  const accentText = legivel(paleta.accent, fundoTexto, escuro ? BRANCO : PRETO);
  const botao = escuro ? paleta.accent : legivel(paleta.accent, BRANCO, PRETO);
  const positivo = escuro ? "#72D6A1" : "#15803D";
  const negativo = escuro ? "#FF949E" : "#B91C1C";
  const warning = escuro ? "#F0C76B" : "#854D0E";
  return {
    "--background": paleta.background,
    "--surface": paleta.surface,
    "--surface-secondary": secundaria,
    "--sidebar-background": paleta.sidebar,
    "--sidebar-text": misturar(BRANCO, paleta.sidebar, 0.18),
    "--sidebar-hover": misturar(paleta.sidebar, BRANCO, 0.08),
    "--sidebar-selected": misturar(paleta.sidebar, paleta.accent, 0.22),
    "--sidebar-accent": legivel(paleta.accent, paleta.sidebar, BRANCO),
    "--sidebar-border": "var(--sidebar-hover)",
    "--primaria": "var(--accent-text)",
    "--menu-item-texto": "var(--sidebar-text)",
    "--menu-item-texto-hover": "var(--sidebar-text)",
    "--chart-series-1": "var(--chart-primary)",
    "--chart-gain": "var(--positive)",
    "--chart-loss": "var(--negative)",
    "--benchmark-ibov": "var(--chart-series-4)",
    "--benchmark-ifix": "var(--chart-series-2)",
    "--benchmark-cdi": "var(--chart-series-7)",
    "--benchmark-ipca": "var(--chart-series-6)",
    "--chart-invested": "var(--chart-series-7)",
    "--chart-real": "var(--chart-series-2)",
    "--chart-optimistic": "var(--chart-series-3)",
    "--chart-pessimistic": "var(--chart-series-7)",
    "--chart-target": "var(--chart-series-4)",
    "--heatmap-positive": "var(--positivo)",
    "--heatmap-negative": "var(--negativo)",
    "--heatmap-strength": "0.22",
    "--heatmap-background": "var(--painel)",
    "--scrollbar-polegar": "var(--border-color)",
    "--scrollbar-polegar-hover": "var(--border-strong)",
    "--topo-borda-rolagem": "var(--border-color)",
    "--versao-texto": "var(--sidebar-text)",
    "--badge-fundo": "var(--text-secondary)",
    "--badge-fundo-importante": "var(--negative)",
    "--text-primary": paleta.text,
    "--text-secondary": legivel(misturar(paleta.text, paleta.surface, 0.3), fundoTexto, escuro ? BRANCO : PRETO),
    "--text-muted": legivel(misturar(paleta.text, paleta.surface, 0.4), fundoTexto, escuro ? BRANCO : PRETO),
    "--border-color": misturar(paleta.surface, paleta.text, escuro ? 0.2 : 0.16),
    "--border-strong": misturar(paleta.surface, paleta.text, 0.3),
    "--accent-primary": paleta.accent,
    "--accent-text": accentText,
    "--accent-hover": legivel(misturar(paleta.accent, escuro ? BRANCO : PRETO, 0.15), fundoTexto, escuro ? BRANCO : PRETO),
    "--accent-subtle": accentSubtle,
    "--positive": positivo,
    "--negative": negativo,
    "--positive-bg": misturar(paleta.surface, positivo, 0.12),
    "--negative-bg": misturar(paleta.surface, negativo, 0.12),
    "--negative-hover": misturar(negativo, PRETO, 0.15),
    "--warning": warning,
    "--warning-bg": misturar(paleta.surface, warning, 0.1),
    "--chart-primary": paleta.accent,
    "--chart-secondary": escuro ? "#BEA8F7" : "#7C3AED",
    "--chart-series-3": escuro ? "#81C8EA" : "#16749C",
    "--chart-series-4": escuro ? "#E7B767" : "#A86509",
    "--chart-series-5": escuro ? "#D9C878" : "#927013",
    "--chart-series-6": escuro ? "#E8A17A" : "#BD581E",
    "--chart-series-7": misturar(paleta.text, paleta.surface, 0.3),
    "--table-header": secundaria,
    "--table-hover": hover,
    "--input-background": paleta.surface,
    "--button-background": botao,
    "--button-hover": misturar(botao, escuro ? BRANCO : PRETO, 0.12),
    "--button-text": escuro ? paleta.sidebar : BRANCO,
    "--overlay": "#00000073",
    "--shadow-color": escuro ? "#00000066" : "#00000026",
    "--badge-text": escuro ? paleta.sidebar : BRANCO,
    ...paleta.tokens,
  };
}

function padrao(): PreferenciasAparencia {
  const legado = localStorage.getItem("investhub:tema");
  return {
    lightTheme: "classicBlue",
    darkTheme: "midnight",
    activeMode: legado === "escuro" || (legado === null && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light",
  };
}

function lerPreferencias(): PreferenciasAparencia {
  aviso = null;
  try {
    const inicial = padrao();
    const salvo = localStorage.getItem(CHAVE_APARENCIA);
    if (!salvo) return inicial;
    const valor: unknown = JSON.parse(salvo);
    if (typeof valor !== "object" || valor === null) throw new Error("Formato inválido.");
    const p = valor as Record<string, unknown>;
    if (typeof p.lightTheme !== "string" || !Object.hasOwn(themes.light, p.lightTheme)
      || typeof p.darkTheme !== "string" || !Object.hasOwn(themes.dark, p.darkTheme)
      || (p.activeMode !== "light" && p.activeMode !== "dark")) throw new Error("Tema ou modo inválido.");
    return { lightTheme: p.lightTheme as TemaClaro, darkTheme: p.darkTheme as TemaEscuro, activeMode: p.activeMode };
  } catch (erro) {
    console.warn("Não foi possível restaurar a aparência.", erro);
    aviso = "Não foi possível restaurar suas preferências de aparência. Revise e salve novamente em Configurações > Aparência.";
    return { lightTheme: "classicBlue", darkTheme: "midnight", activeMode: "light" };
  }
}

let preferencias = lerPreferencias();

export function aplicarTema(p: PreferenciasAparencia) {
  const paleta = p.activeMode === "light" ? themes.light[p.lightTheme] : themes.dark[p.darkTheme];
  const raiz = document.documentElement;
  for (const [nome, valor] of Object.entries(estiloTema(paleta, p.activeMode))) raiz.style.setProperty(nome, valor);
  raiz.style.colorScheme = p.activeMode;
  raiz.dataset.tema = p.activeMode === "dark" ? "escuro" : "claro";
  raiz.dataset.theme = p.activeMode === "dark" ? p.darkTheme : p.lightTheme;
  raiz.dataset.aparenciaPronta = "true";
}

export function iniciarAparencia() {
  aplicarTema(preferencias);
}

function publicar() {
  aplicarTema(preferencias);
  ouvintes.forEach((ouvinte) => ouvinte());
}

export function salvarAparencia(novas: PreferenciasAparencia) {
  // Só aplica após a gravação: armazenamento bloqueado nunca produz uma confirmação falsa.
  localStorage.setItem(CHAVE_APARENCIA, JSON.stringify(novas));
  preferencias = novas;
  aviso = null;
  publicar();
}

function aoArmazenar(evento: StorageEvent) {
  if (evento.storageArea !== localStorage || (evento.key !== CHAVE_APARENCIA && evento.key !== null)) return;
  preferencias = lerPreferencias();
  publicar();
}

function assinar(ouvinte: () => void) {
  if (!ouvintes.size) window.addEventListener("storage", aoArmazenar);
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
    if (!ouvintes.size) window.removeEventListener("storage", aoArmazenar);
  };
}

export function useAparencia() {
  const atuais = useSyncExternalStore(assinar, () => preferencias);
  return { preferencias: atuais, aviso };
}
