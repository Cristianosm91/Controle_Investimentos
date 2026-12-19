"""Valida as skills de .github/skills, os demais .md de .github e o espelho .agent (cópia fiel de .github).

Regras: SKILL.md presente, `name` igual ao nome da pasta, `description` preenchida com até 1024
caracteres e SKILL.md com menos de 500 linhas; todo .md de .github sem BOM e com links relativos
resolvendo; espelho idêntico à fonte. Uso: python scripts/validar_skills.py (sai com código 1 se houver
problema).
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

from sincronizar_skills import ESPELHO, FONTE, IGNORADOS, RAIZ, SKILLS, diferencas

BOM = b"\xef\xbb\xbf"
LIMITE_DESCRICAO = 1024
LIMITE_LINHAS = 500
_CHAVE = re.compile(r"^([A-Za-z][\w-]*):\s*(.*)$")
_LINK = re.compile(r"!?\[[^\]]*\]\(\s*(<[^>]+>|[^)\s]+)")
_CODIGO_INLINE = re.compile(r"`[^`]*`")
_CERCA = re.compile(r"^\s*(```|~~~)")
_NAO_RELATIVO = re.compile(r"^(?:[a-z][a-z0-9+.-]*:|#|/)", re.IGNORECASE)


def frontmatter(texto: str) -> dict[str, str] | None:
    """Lê os campos escalares do frontmatter YAML (aspas simples/duplas, texto puro e blocos > ou |)."""
    linhas = texto.splitlines()
    if not linhas or linhas[0].strip() != "---":
        return None
    fim = next((i for i in range(1, len(linhas)) if linhas[i].strip() == "---"), None)
    if fim is None:
        return None
    campos: dict[str, str] = {}
    i = 1
    while i < fim:
        encontrado = _CHAVE.match(linhas[i])
        i += 1
        if not encontrado:
            continue
        chave, valor = encontrado.group(1), encontrado.group(2).strip()
        continuacao = []
        while i < fim and (not linhas[i].strip() or linhas[i][:1] in (" ", "\t")):
            continuacao.append(linhas[i].strip())
            i += 1
        if valor[:1] in (">", "|"):
            valor = (" " if valor[0] == ">" else "\n").join(continuacao).strip()
        else:
            valor = " ".join([valor, *continuacao]).strip()
            if len(valor) >= 2 and valor[0] == valor[-1] == "'":
                valor = valor[1:-1].replace("''", "'")
            elif len(valor) >= 2 and valor[0] == valor[-1] == '"':
                valor = valor[1:-1].replace('\\"', '"')
        campos[chave] = valor
    return campos


def links_relativos(texto: str) -> list[tuple[int, str]]:
    """(linha, destino) dos links Markdown relativos, ignorando blocos e trechos de código."""
    encontrados = []
    em_codigo = False
    for numero, linha in enumerate(texto.splitlines(), start=1):
        if _CERCA.match(linha):
            em_codigo = not em_codigo
            continue
        if em_codigo:
            continue
        for destino in _LINK.findall(_CODIGO_INLINE.sub("", linha)):
            destino = destino.strip("<>").split("#", 1)[0]
            if destino and not _NAO_RELATIVO.match(destino):
                encontrados.append((numero, destino))
    return encontrados


def _validar_markdown(md: Path, rotulo: str) -> list[str]:
    """BOM e links relativos de um .md; `rotulo` identifica o arquivo nas mensagens."""
    erros: list[str] = []
    conteudo = md.read_bytes()
    if conteudo.startswith(BOM):
        erros.append(f"{rotulo}: começa com BOM")
    for linha, destino in links_relativos(conteudo.decode("utf-8-sig")):
        if not (md.parent / destino).exists():
            erros.append(f"{rotulo}:{linha}: link quebrado -> {destino}")
    return erros


def validar_skill(pasta: Path) -> list[str]:
    erros: list[str] = []
    skill = pasta / "SKILL.md"
    if not skill.is_file():
        return [f"{pasta.name}: falta SKILL.md"]
    bruto = skill.read_bytes()
    texto = bruto.decode("utf-8-sig")
    campos = frontmatter(texto)
    if campos is None:
        erros.append(f"{pasta.name}/SKILL.md: frontmatter ausente ou sem fechamento '---'")
        campos = {}
    nome = campos.get("name", "")
    if nome != pasta.name:
        erros.append(f"{pasta.name}/SKILL.md: name '{nome}' difere do nome da pasta")
    descricao = campos.get("description", "")
    if not descricao:
        erros.append(f"{pasta.name}/SKILL.md: description vazia")
    elif len(descricao) > LIMITE_DESCRICAO:
        erros.append(f"{pasta.name}/SKILL.md: description com {len(descricao)} caracteres (máximo {LIMITE_DESCRICAO})")
    if len(texto.splitlines()) >= LIMITE_LINHAS:
        erros.append(f"{pasta.name}/SKILL.md: {len(texto.splitlines())} linhas (deve ter menos de {LIMITE_LINHAS})")
    for md in sorted(pasta.rglob("*.md")):
        if not IGNORADOS.intersection(md.relative_to(pasta).parts):
            erros.extend(_validar_markdown(md, md.relative_to(SKILLS).as_posix()))
    return erros


def validar() -> list[str]:
    if not SKILLS.is_dir():
        return [f"pasta de skills não encontrada: {SKILLS}"]
    erros: list[str] = []
    for pasta in sorted(p for p in SKILLS.iterdir() if p.is_dir()):
        erros.extend(validar_skill(pasta))
    for md in sorted(FONTE.rglob("*.md")):
        relativo = md.relative_to(FONTE)
        if relativo.parts[0] != SKILLS.name and not IGNORADOS.intersection(relativo.parts):
            erros.extend(_validar_markdown(md, md.relative_to(RAIZ).as_posix()))
    faltando, divergentes, sobrando = diferencas()
    espelho = ESPELHO.relative_to(RAIZ).as_posix()
    erros.extend(f"{espelho}: falta {r.as_posix()}" for r in faltando)
    erros.extend(f"{espelho}: diverge da fonte em {r.as_posix()}" for r in divergentes)
    erros.extend(f"{espelho}: sobra {r.as_posix()} (não existe na fonte)" for r in sobrando)
    if faltando or divergentes or sobrando:
        erros.append(f"{espelho}: rode python scripts/sincronizar_skills.py")
    return erros


def main() -> int:
    erros = validar()
    for erro in erros:
        print(erro, file=sys.stderr)
    if erros:
        print(f"\n{len(erros)} problema(s) nas skills.", file=sys.stderr)
        return 1
    total = sum(1 for p in SKILLS.iterdir() if p.is_dir())
    print(f"Skills OK: {total} validada(s) e espelho sincronizado.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
