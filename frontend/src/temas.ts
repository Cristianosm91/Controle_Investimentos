import { useSyncExternalStore, type CSSProperties } from "react";

export type Modo = "light" | "dark";
export interface Paleta {
  nome: string;
  background: string;
  surface: string;
  sidebar: string;
  text: string;
  accent: string;
}

export const themes = {
  light: {
    classicBlue: { nome: "Clássico Blue", background: "#F5F7FB", surface: "#FFFFFF", sidebar: "#10182E", text: "#18243A", accent: "#4263EB" },
    arctic: { nome: "Arctic", background: "#EEF5FB", surface: "#FFFFFF", sidebar: "#173650", text: "#1C364E", accent: "#1686BF" },
    lavender: { nome: "Lavender", background: "#F7F5FC", surface: "#FFFFFF", sidebar: "#29223F", text: "#302846", accent: "#8061CA" },
    silver: { nome: "Silver", background: "#F0F2F5", surface: "#FFFFFF", sidebar: "#242B38", text: "#252D3A", accent: "#536E9D" },
    ivory: { nome: "Ivory", background: "#FAF8F5", surface: "#FFFDFB", sidebar: "#303147", text: "#302E38", accent: "#6A6FBC" },
    originalLight: { nome: "Original claro", background: "#F8FAFC", surface: "#FFFFFF", sidebar: "#0F172A", text: "#1E293B", accent: "#2563EB" },
  },
  dark: {
    midnight: { nome: "Midnight", background: "#0B1222", surface: "#162035", sidebar: "#080E1C", text: "#EDF2FF", accent: "#6B8DFF" },
    graphite: { nome: "Graphite", background: "#191B20", surface: "#262930", sidebar: "#101217", text: "#F0F2F7", accent: "#B09AF4" },
    deepNavy: { nome: "Deep Navy", background: "#0B1829", surface: "#14263C", sidebar: "#07111E", text: "#E5F1FF", accent: "#52A7E6" },
    obsidian: { nome: "Obsidian", background: "#101116", surface: "#1C1F28", sidebar: "#090A10", text: "#F2F0F7", accent: "#B18DF2" },
    slate: { nome: "Slate", background: "#202631", surface: "#2B3441", sidebar: "#141B25", text: "#EDF2F8", accent: "#8AB4E8" },
    originalDark: { nome: "Original escuro", background: "#0D1220", surface: "#151B2B", sidebar: "#0A0E19", text: "#E6E9F2", accent: "#5B8DEF" },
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
