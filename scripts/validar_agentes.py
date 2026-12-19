#!/usr/bin/env python3
"""Valida frontmatter, limites e referências locais dos agentes Copilot."""

from __future__ import annotations

import ast
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
AGENTES = Path(".github/agents")
ARQUIVO_INSTRUCOES = ".github/copilot-instructions.md"
AGENTES_APROVADOS = frozenset(
    {"planejador", "revisor", "dominio-financeiro", "testador", "release-devops"}
)
LIMITE_DESCRICAO = 300
LIMITE_LINHAS_CORPO = 120

_CAMPO = re.compile(r"^([A-Za-z][\w-]*):\s*(.*?)\s*$")
_LINK = re.compile(r"!?\[[^\]]*\]\(\s*(<[^>]+>|[^)\s]+)")
_CAMINHO = re.compile(
    r"(?<![\w./-])(?:[\w.-]+[/\\])+[\w.*{}<>-]+\."
    r"(?:agent\.md|md|py|yml|yaml|toml|json|css|tsx|ts|jsx|html)\b"
    r"|(?<![\w./-])[\w.*{}<>-]+\."
    r"(?:agent\.md|md|py|yml|yaml|toml|json|css|tsx|ts|jsx|html)\b"
    r"|(?<![\w./-])(?:\.github|\.agent|backend|frontend|scripts|docs|avaliacoes)"
    r"(?:[/\\][\w.*{}<>-]+)*[/\\]?"
)
_SOMENTE_LEITURA = re.compile(
    r"\bvocê é somente leitura\b|\bnão edite arquivos\b|\bnão altere arquivos\b",
    re.IGNORECASE,
)
_FERRAMENTAS_ESCRITA = {"edit", "write", "multiedit", "notebookedit"}
_NAO_RELATIVO = re.compile(r"^(?:[a-z][a-z0-9+.-]*:|#|[/\\])", re.IGNORECASE)


def _ler_frontmatter(texto: str) -> tuple[dict[str, str], str] | None:
    linhas = texto.splitlines()
    if not linhas or linhas[0].strip() != "---":
        return None
    fim = next((i for i in range(1, len(linhas)) if linhas[i].strip() == "---"), None)
    if fim is None:
        return None

    campos: dict[str, str] = {}
    indice = 1
    while indice < fim:
        campo = _CAMPO.match(linhas[indice])
        indice += 1
        if not campo:
            continue
        chave, valor = campo.groups()
        valor = valor.strip()
        continuacao: list[str] = []
        while indice < fim and (
            not linhas[indice].strip() or linhas[indice][:1] in (" ", "\t")
        ):
            continuacao.append(linhas[indice].strip())
            indice += 1
        if valor.startswith((">", "|")):
            separador = "\n" if valor.startswith("|") else " "
            valor = separador.join(parte for parte in continuacao if parte).strip()
        elif not valor and chave == "tools":
            itens = [
                parte[2:].strip().strip("\"'")
                for parte in continuacao
                if parte.startswith("- ")
            ]
            if itens:
                valor = repr(itens)
        else:
            valor = " ".join([valor, *continuacao]).strip()
        campos[chave] = valor.strip("\"'")
    corpo = "\n".join(linhas[fim + 1 :]).lstrip("\n")
    return campos, corpo


def _ler_ferramentas(valor: str) -> list[str] | None:
    try:
        ferramentas = ast.literal_eval(valor)
    except (SyntaxError, ValueError):
        ferramentas = [parte.strip() for parte in valor.split(",") if parte.strip()]
    if isinstance(ferramentas, str):
        return [parte.strip() for parte in ferramentas.split(",") if parte.strip()]
    if isinstance(ferramentas, list) and all(isinstance(item, str) for item in ferramentas):
        return ferramentas
    return None


def _referencias_caminhos(
    texto: str, arquivo: Path, raiz: Path
) -> list[tuple[int, Path]]:
    referencias: set[tuple[int, Path]] = set()
    for numero, linha in enumerate(texto.splitlines(), start=1):
        for destino in _LINK.findall(linha):
            caminho = destino.strip("<>").split("#", 1)[0].split("?", 1)[0]
            if caminho and not _NAO_RELATIVO.match(caminho):
                referencias.add((numero, (arquivo.parent / caminho).resolve()))
        for encontrado in _CAMINHO.finditer(linha):
            caminho = encontrado.group(0).replace("\\", "/")
            if any(caractere in caminho for caractere in "*{}<>"):
                continue
            referencias.add((numero, (raiz / caminho).resolve()))
    return sorted(referencias, key=lambda item: (item[0], str(item[1])))


def validar(raiz: Path = RAIZ) -> list[str]:
    pasta = raiz / AGENTES
    if not pasta.is_dir():
        return [f"{AGENTES.as_posix()}: diretório de agentes não encontrado"]

    erros: list[str] = []
    nomes: dict[str, Path] = {}
    arquivos = sorted(pasta.glob("*.md"))
    if not arquivos:
        return [f"{AGENTES.as_posix()}: nenhum arquivo *.agent.md encontrado"]

    esperados = {f"{nome}.agent.md" for nome in AGENTES_APROVADOS}
    encontrados = {arquivo.name for arquivo in arquivos}
    for nome in sorted(esperados - encontrados):
        erros.append(f"{AGENTES.as_posix()}/{nome}: agente aprovado ausente")
    for nome in sorted(encontrados - esperados):
        erros.append(f"{AGENTES.as_posix()}/{nome}: perfil não aprovado para este projeto")

    for arquivo in arquivos:
        relativo = arquivo.relative_to(raiz).as_posix()
        try:
            texto = arquivo.read_text(encoding="utf-8")
        except (OSError, UnicodeError) as erro:
            erros.append(f"{relativo}: não foi possível ler o arquivo ({erro})")
            continue

        dados = _ler_frontmatter(texto)
        if dados is None:
            erros.append(f"{relativo}: frontmatter ausente ou sem fechamento '---'")
            continue
        campos, corpo = dados

        nome = campos.get("name", "").strip()
        esperado = arquivo.name.removesuffix(".agent.md")
        if not nome:
            erros.append(f"{relativo}: campo name ausente")
        elif nome != esperado:
            erros.append(f"{relativo}: name '{nome}' difere do nome do arquivo '{esperado}'")
        chave_nome = nome.casefold()
        if chave_nome in nomes:
            erros.append(
                f"{relativo}: name '{nome}' duplicado também em "
                f"{nomes[chave_nome].relative_to(raiz).as_posix()}"
            )
        elif nome:
            nomes[chave_nome] = arquivo

        descricao = campos.get("description", "").strip()
        if not descricao:
            erros.append(f"{relativo}: description ausente ou vazia")
        elif len(descricao) > LIMITE_DESCRICAO:
            erros.append(
                f"{relativo}: description tem {len(descricao)} caracteres "
                f"(máximo {LIMITE_DESCRICAO})"
            )

        linhas_corpo = len(corpo.splitlines())
        if linhas_corpo > LIMITE_LINHAS_CORPO:
            erros.append(
                f"{relativo}: corpo tem {linhas_corpo} linhas "
                f"(máximo {LIMITE_LINHAS_CORPO})"
            )

        if "tools" not in campos:
            erros.append(f"{relativo}: campo tools ausente; restrinja as ferramentas por papel")
            ferramentas: list[str] = []
        else:
            ferramentas_lidas = _ler_ferramentas(campos["tools"])
            if ferramentas_lidas is None:
                erros.append(f"{relativo}: tools deve ser uma lista ou sequência de nomes")
                ferramentas = []
            else:
                ferramentas = ferramentas_lidas

        if _SOMENTE_LEITURA.search(corpo) or _SOMENTE_LEITURA.search(descricao):
            proibidas = sorted(_FERRAMENTAS_ESCRITA.intersection(f.lower() for f in ferramentas))
            if proibidas:
                erros.append(
                    f"{relativo}: agente somente leitura lista ferramenta(s) de escrita: "
                    f"{', '.join(proibidas)}"
                )

        ponteiro = corpo.lower()
        if (
            "regras comuns" not in ponteiro
            or "contrato de entrega" not in ponteiro
            or ARQUIVO_INSTRUCOES not in corpo
        ):
            erros.append(
                f"{relativo}: falta ponteiro para regras comuns e contrato de entrega "
                f"em {ARQUIVO_INSTRUCOES}"
            )

        for linha, destino in _referencias_caminhos(texto, arquivo, raiz.resolve()):
            if not destino.exists():
                try:
                    caminho = destino.relative_to(raiz.resolve()).as_posix()
                except ValueError:
                    caminho = str(destino)
                erros.append(f"{relativo}:{linha}: caminho referenciado não existe -> {caminho}")

    return erros


def main() -> int:
    erros = validar()
    if erros:
        for erro in erros:
            print(erro, file=sys.stderr)
        print(f"\n{len(erros)} problema(s) nos agentes.", file=sys.stderr)
        return 1
    total = sum(1 for _ in (RAIZ / AGENTES).glob("*.agent.md"))
    print(f"Agentes OK: {total} validados.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
