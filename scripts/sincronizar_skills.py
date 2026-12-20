"""Copia .github (fonte única) para o espelho .agent, que deve ser uma cópia fiel.

Uso:
    python scripts/sincronizar_skills.py                  # copia novos/alterados e lista sobras do espelho
    python scripts/sincronizar_skills.py --remover-extras # também apaga do espelho o que não existe na fonte

Sem --remover-extras nada é apagado; se houver sobras, sai com código 1.
"""

from __future__ import annotations

import argparse
import os
import shutil
import stat
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / ".github"
ESPELHO = RAIZ / ".agent"
SKILLS = FONTE / "skills"
IGNORADOS = {"__pycache__", ".pytest_cache", "agents"}


def listar(pasta: Path) -> dict[Path, Path]:
    """Arquivos da árvore indexados pelo caminho relativo, sem caches gerados."""
    if not pasta.is_dir():
        return {}
    return {
        arquivo.relative_to(pasta): arquivo
        for arquivo in sorted(pasta.rglob("*"))
        if arquivo.is_file() and not IGNORADOS.intersection(arquivo.relative_to(pasta).parts)
    }


def diferencas(fonte: Path = FONTE, espelho: Path = ESPELHO) -> tuple[list[Path], list[Path], list[Path]]:
    """(faltando no espelho, divergentes, sobrando no espelho), em caminhos relativos."""
    origem, copia = listar(fonte), listar(espelho)
    faltando = [r for r in origem if r not in copia]
    divergentes = [r for r in origem if r in copia and origem[r].read_bytes() != copia[r].read_bytes()]
    sobrando = [r for r in copia if r not in origem]
    return faltando, divergentes, sobrando


def _remover_pastas_vazias(pasta: Path) -> None:
    for sub in sorted((p for p in pasta.rglob("*") if p.is_dir()), key=lambda p: len(p.parts), reverse=True):
        if not any(sub.iterdir()):
            # Pastas sincronizadas pelo OneDrive ficam com o atributo somente leitura, que impede o rmdir.
            os.chmod(sub, stat.S_IWRITE | stat.S_IREAD | stat.S_IEXEC)
            sub.rmdir()


def sincronizar(remover_extras: bool = False, fonte: Path = FONTE, espelho: Path = ESPELHO) -> int:
    if not fonte.is_dir():
        print(f"Fonte não encontrada: {fonte}", file=sys.stderr)
        return 1
    faltando, divergentes, sobrando = diferencas(fonte, espelho)
    for relativo in faltando + divergentes:
        destino = espelho / relativo
        destino.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(fonte / relativo, destino)
        print(f"copiado: {relativo.as_posix()}")
    if remover_extras:
        for relativo in sobrando:
            (espelho / relativo).unlink()
            print(f"removido do espelho: {relativo.as_posix()}")
        _remover_pastas_vazias(espelho)
        sobrando = []
    for relativo in sobrando:
        print(f"sobra no espelho (não existe na fonte): {relativo.as_posix()}", file=sys.stderr)
    if sobrando:
        print("Revise as sobras e rode de novo com --remover-extras para apagá-las.", file=sys.stderr)
        return 1
    print(f"Espelho sincronizado: {len(faltando) + len(divergentes)} arquivo(s) copiado(s).")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--remover-extras", action="store_true", help="apaga do espelho arquivos que não existem na fonte")
    return sincronizar(parser.parse_args().remover_extras)


if __name__ == "__main__":
    sys.exit(main())
