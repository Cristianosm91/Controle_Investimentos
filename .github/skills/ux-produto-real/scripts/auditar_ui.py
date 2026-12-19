#!/usr/bin/env python3
"""Auditor estático de padrões "cara de IA" em CSS, HTML, JSX/TSX, Vue e Svelte.

Heurístico: procura padrões no texto. Não renderiza a tela, não mede contraste e não conhece a paleta.
Uso:  python auditar_ui.py [CAMINHO ...] [--strict] [--json]
Saída: 0 = sem AVISO (ou sem --strict); 1 = há AVISO com --strict; 2 = caminho inválido.
Só usa a biblioteca padrão.
"""

from __future__ import annotations

import argparse
import colorsys
import json
import re
import sys
from collections import Counter
from pathlib import Path

EXTENSOES = {".css", ".scss", ".sass", ".less", ".html", ".htm", ".jsx", ".tsx", ".vue", ".svelte"}
IGNORAR = {"node_modules", ".git", "dist", "build", ".venv", "venv", "__pycache__", "coverage", ".next",
           "playwright-report", "test-results", ".vite"}
LIMITE_BYTES = 1_000_000

RE_HEX = re.compile(r"#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b")
RE_GRADIENTE = re.compile(r"(linear|radial|conic)-gradient\(", re.I)
RE_SOMBRA = re.compile(r"(?<![-\w])box-shadow\s*:\s*([^;}{]+)", re.I)
RE_COR = re.compile(r"(rgba?|hsla?|color-mix|var)\([^)]*\)|#[0-9a-fA-F]+", re.I)
RE_COMPRIMENTO = re.compile(r"(?<![\w.#-])(-?\d*\.?\d+)(?:px)?(?![\w%])")
RE_RAIO = re.compile(r"border-radius\s*:\s*(\d+(?:\.\d+)?)px", re.I)
RE_TRACKING = re.compile(r"letter-spacing\s*:\s*(-?\d*\.?\d+)(em|px|rem)", re.I)
RE_ANIM_INF = re.compile(r"animation[^;}{]*infinite", re.I)
ANIM_OK = re.compile(r"spin|pulse|pulso|shimmer|skeleton|load|carreg", re.I)

ESTADOS = {
    "vazio": re.compile(r"vazio|empty|sem dados|nenhum[a]?\b|no[- ]results", re.I),
    "carregando": re.compile(r"skeleton|esqueleto|carregando|loading|aria-busy|spinner", re.I),
    "erro": re.compile(r"\berro\b|\berror\b|falha|role=[\"']alert", re.I),
    "sem permissão": re.compile(r"permiss|forbidden|\b403\b|sem acesso|unauthori[sz]ed|n[ãa]o autorizado", re.I),
}


def matiz_saturacao(hex_cor: str) -> tuple[float, float] | None:
    h = hex_cor.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    hue, sat, _ = colorsys.rgb_to_hsv(r, g, b)
    return hue * 360, sat


def camadas_sombra(valor: str) -> list[str]:
    camadas, nivel, atual = [], 0, ""
    for ch in valor:
        nivel += ch == "("
        nivel -= ch == ")"
        if ch == "," and nivel == 0:
            camadas.append(atual)
            atual = ""
        else:
            atual += ch
    camadas.append(atual)
    return [c.strip() for c in camadas if c.strip()]


def arquivos(caminhos: list[Path]):
    for base in caminhos:
        if base.is_file():
            yield base
            continue
        for p in sorted(base.rglob("*")):
            if p.suffix.lower() in EXTENSOES and p.is_file() and not (set(p.parts) & IGNORAR):
                if p.stat().st_size <= LIMITE_BYTES:
                    yield p


def auditar(caminhos: list[Path]) -> tuple[list[dict], int]:
    achados: list[dict] = []
    textos: dict[Path, str] = {}

    def add(nivel: str, regra: str, arq: Path, linha: int, trecho: str) -> None:
        achados.append({"nivel": nivel, "regra": regra, "arquivo": str(arq), "linha": linha,
                        "trecho": trecho.strip()[:140]})

    for arq in arquivos(caminhos):
        texto = arq.read_text(encoding="utf-8-sig", errors="replace")
        textos[arq] = texto
        raios: Counter = Counter()
        tw_raio = 0
        for n, linha in enumerate(texto.splitlines(), 1):
            if RE_GRADIENTE.search(linha) or re.search(r"\bbg-gradient-to|\bfrom-(purple|violet|indigo|fuchsia)", linha):
                roxo = any(
                    (ms := matiz_saturacao(m.group(0))) and 240 <= ms[0] <= 330 and ms[1] > 0.4
                    for m in RE_HEX.finditer(linha)
                ) or re.search(r"(purple|violet|indigo|fuchsia)", linha, re.I)
                if roxo:
                    add("AVISO", "gradiente roxo/azul", arq, n, linha)
                else:
                    add("INFO", "gradiente (confirmar se é escala de gráfico ou marca)", arq, n, linha)
            if re.search(r"background-clip\s*:\s*text|bg-clip-text", linha, re.I):
                add("AVISO", "texto com preenchimento em gradiente", arq, n, linha)
            if re.search(r"backdrop-filter|backdrop-blur", linha, re.I):
                add("AVISO", "glassmorphism (backdrop-filter)", arq, n, linha)
            m = RE_SOMBRA.search(linha)
            if m:
                for camada in camadas_sombra(m.group(1)):
                    if camada.lower().startswith("inset"):
                        continue
                    nums = [float(x) for x in RE_COMPRIMENTO.findall(RE_COR.sub(" ", camada))]
                    x, y, blur = (nums + [0, 0, 0])[:3]
                    preto = re.search(r"rgba?\(\s*0[\s,]+0[\s,]+0|#000\b|#0000\b", camada, re.I)
                    if blur >= 24:
                        add("AVISO", "sombra difusa pesada (blur >= 24px)", arq, n, linha)
                        break
                    if x == 0 and y == 0 and blur >= 8 and not preto:
                        add("AVISO", "glow (sombra sem deslocamento e colorida)", arq, n, linha)
                        break
            if re.search(r"text-shadow\s*:[^;]*\d+px[^;]*\d+px[^;]*[1-9]\d*px", linha, re.I) or \
               re.search(r"drop-shadow\(\s*0(px)?\s+0(px)?\s+\d", linha, re.I):
                add("AVISO", "glow (text-shadow/drop-shadow sem deslocamento)", arq, n, linha)
            if re.search(r"\bshadow-(xl|2xl)\b|shadow-\[0_0_", linha):
                add("AVISO", "sombra pesada/glow (Tailwind)", arq, n, linha)
            for r in RE_RAIO.finditer(linha):
                raios[float(r.group(1))] += 1
            tw_raio += len(re.findall(r"\brounded-(xl|2xl|3xl)\b", linha))
            t = RE_TRACKING.search(linha)
            if t:
                v, un = float(t.group(1)), t.group(2)
                if (un in ("em", "rem") and v > 0.06) or (un == "px" and v > 1):
                    add("AVISO", "tracking artificial (letter-spacing alto)", arq, n, linha)
            if re.search(r"\btracking-(wider|widest)\b", linha):
                add("AVISO", "tracking artificial (Tailwind)", arq, n, linha)
            if re.search(r"font-weight\s*:\s*(800|900)|\bfont-(extrabold|black)\b", linha):
                add("AVISO", "peso de fonte exagerado (800/900)", arq, n, linha)
            if RE_ANIM_INF.search(linha) and not ANIM_OK.search(linha):
                add("AVISO", "animação infinita decorativa", arq, n, linha)
            if re.search(r"\banimate-(bounce|ping)\b", linha):
                add("AVISO", "animação decorativa (Tailwind)", arq, n, linha)
        total = sum(raios.values())
        if total >= 6:
            valor, qtd = raios.most_common(1)[0]
            if valor >= 12 and qtd / total >= 0.6:
                add("AVISO", f"raio uniforme: {valor:g}px em {qtd} de {total} declarações", arq, 1, "border-radius")
        if tw_raio >= 8:
            add("AVISO", f"raio grande repetido (rounded-xl/2xl/3xl x{tw_raio})", arq, 1, "rounded-*")

    tudo = "\n".join(textos.values())
    if textos:
        if re.search(r"transition|animation\s*:|animate-", tudo) and not re.search(r"prefers-reduced-motion|motion-reduce", tudo):
            add("AVISO", "há transição/animação, mas nenhum tratamento de prefers-reduced-motion", Path("(projeto)"), 0, "")
        if re.search(r"<table|<Table|role=[\"'](table|grid)", tudo) and \
                not re.search(r"tabular-nums|font-variant-numeric|tabular", tudo):
            add("AVISO", "há tabela, mas nenhum uso de tabular-nums", Path("(projeto)"), 0, "")
        for nome, padrao in ESTADOS.items():
            if not padrao.search(tudo):
                add("INFO", f"nenhum indício do estado '{nome}': confirmar manualmente", Path("(projeto)"), 0, "")
    return achados, len(textos)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("caminhos", nargs="*", default=["."])
    ap.add_argument("--strict", action="store_true", help="sair com código 1 se houver AVISO")
    ap.add_argument("--json", action="store_true", help="saída em JSON")
    args = ap.parse_args()

    caminhos = [Path(c) for c in args.caminhos]
    faltando = [str(c) for c in caminhos if not c.exists()]
    if faltando:
        print("Caminho não encontrado:", ", ".join(faltando), file=sys.stderr)
        return 2

    achados, n_arquivos = auditar(caminhos)
    avisos = sum(a["nivel"] == "AVISO" for a in achados)
    if args.json:
        print(json.dumps({"arquivos": n_arquivos, "avisos": avisos, "achados": achados}, ensure_ascii=False, indent=2))
    else:
        print(f"{n_arquivos} arquivo(s) analisado(s). Verificação estática e heurística: não substitui revisão visual.\n")
        for a in sorted(achados, key=lambda a: (a["nivel"] != "AVISO", a["arquivo"], a["linha"])):
            local = f"{a['arquivo']}:{a['linha']}" if a["linha"] else a["arquivo"]
            trecho = f"  | {a['trecho']}" if a["trecho"] else ""
            print(f"[{a['nivel']}] {a['regra']} — {local}{trecho}")
        print(f"\nResumo: {avisos} aviso(s), {len(achados) - avisos} info.")
    return 1 if (args.strict and avisos) else 0


if __name__ == "__main__":
    sys.exit(main())
