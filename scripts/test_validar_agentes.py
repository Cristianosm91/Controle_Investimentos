from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from scripts.validar_agentes import validar

PONTEIRO = (
    'Siga as regras comuns e o contrato de entrega da seção "Agentes" em '
    "`.github/copilot-instructions.md`."
)


class ValidarAgentesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.diretorio = tempfile.TemporaryDirectory()
        self.raiz = Path(self.diretorio.name)
        self.agentes = self.raiz / ".github" / "agents"
        self.agentes.mkdir(parents=True)
        (self.raiz / ".github" / "copilot-instructions.md").write_text(
            "Regras comuns e contrato de entrega.", encoding="utf-8"
        )
        for nome in (
            "planejador",
            "revisor",
            "dominio-financeiro",
            "testador",
            "release-devops",
        ):
            self.criar_agente(arquivo=nome, nome=nome)

    def tearDown(self) -> None:
        self.diretorio.cleanup()

    def criar_agente(
        self,
        arquivo: str = "planejador",
        nome: str = "planejador",
        descricao: str = "Planeja mudanças do projeto.",
        ferramentas: str | None = '["read", "search"]',
        corpo: str = PONTEIRO,
    ) -> Path:
        linhas = ["---", f"name: {nome}", f"description: {descricao}"]
        if ferramentas is not None:
            linhas.append(f"tools: {ferramentas}")
        linhas.extend(["---", "", corpo])
        destino = self.agentes / f"{arquivo}.agent.md"
        destino.write_text("\n".join(linhas) + "\n", encoding="utf-8")
        return destino

    def test_agente_valido_com_lista_yaml_em_bloco(self) -> None:
        arquivo = self.agentes / "planejador.agent.md"
        arquivo.write_text(
            "\n".join(
                [
                    "---",
                    "name: planejador",
                    "description: Planeja mudanças do projeto.",
                    "tools:",
                    "  - read",
                    "  - search",
                    "---",
                    "",
                    PONTEIRO,
                ]
            ),
            encoding="utf-8",
        )

        self.assertEqual(validar(self.raiz), [])

    def test_rejeita_agente_nao_aprovado(self) -> None:
        self.criar_agente(arquivo="implementador", nome="implementador")

        erros = validar(self.raiz)

        self.assertTrue(
            any("implementador.agent.md" in erro and "não aprovado" in erro for erro in erros)
        )

    def test_exige_release_devops_no_conjunto_aprovado(self) -> None:
        (self.agentes / "release-devops.agent.md").unlink()

        erros = validar(self.raiz)

        self.assertTrue(
            any("release-devops.agent.md" in erro and "ausente" in erro for erro in erros)
        )

    def test_rejeita_perfil_extra_com_extensao_md(self) -> None:
        arquivo = self.criar_agente(arquivo="extra", nome="extra")
        arquivo.rename(self.agentes / "extra.md")

        erros = validar(self.raiz)

        self.assertTrue(any("extra.md" in erro and "não aprovado" in erro for erro in erros))

    def test_rejeita_nome_descricao_e_corpo_invalidos(self) -> None:
        corpo_longo = "\n".join([PONTEIRO, *("linha" for _ in range(120))])
        self.criar_agente(
            nome="outro",
            descricao="x" * 301,
            corpo=corpo_longo,
        )

        erros = validar(self.raiz)

        self.assertTrue(any("difere do nome do arquivo" in erro for erro in erros))
        self.assertTrue(any("máximo 300" in erro for erro in erros))
        self.assertTrue(any("máximo 120" in erro for erro in erros))

    def test_exige_tools_e_ponteiros_comuns(self) -> None:
        self.criar_agente(ferramentas=None, corpo="Sem os ponteiros obrigatórios.")

        erros = validar(self.raiz)

        self.assertTrue(any("campo tools ausente" in erro for erro in erros))
        self.assertTrue(any("falta ponteiro" in erro for erro in erros))

    def test_rejeita_ferramenta_de_escrita_em_agente_somente_leitura(self) -> None:
        self.criar_agente(
            ferramentas='["read", "edit"]',
            corpo="Você é somente leitura. " + PONTEIRO,
        )

        erros = validar(self.raiz)

        self.assertTrue(any("somente leitura" in erro for erro in erros))

    def test_rejeita_nomes_duplicados_e_caminhos_inexistentes(self) -> None:
        self.criar_agente(corpo=PONTEIRO + " Leia `.github/skills/ausente/SKILL.md`.")
        self.criar_agente(arquivo="revisor", nome="planejador")

        erros = validar(self.raiz)

        self.assertTrue(any("duplicado" in erro for erro in erros))
        self.assertTrue(any("caminho referenciado não existe" in erro for erro in erros))


if __name__ == "__main__":
    unittest.main()
