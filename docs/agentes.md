# Agentes Copilot do InvestHub+

## Conjunto aprovado e fonte de verdade

Somente cinco perfis estão aprovados. Novos agentes exigem aprovação explícita.
As [instruções do projeto](../.github/copilot-instructions.md#agentes) definem
regras comuns e contrato de entrega; as skills em `.github/skills/` definem procedimentos.
Edite perfis somente em `.github/agents/`; `.agent/` é espelho gerado, não outra fonte.

## Quando usar e limites

| Agente | Quando usar | Pode | Não pode |
|---|---|---|---|
| [planejador](../.github/agents/planejador.agent.md) | Pedido com múltiplos passos ou decisões abertas | Ler, pesquisar e propor plano, critérios e riscos | Editar, executar comandos ou presumir decisões |
| [testador](../.github/agents/testador.agent.md) | Definir testes antes ou independentemente da implementação | Ler, pesquisar e editar testes no escopo | Alterar produção, migrações ou dependências; executar comandos; inventar regra esperada |
| [revisor](../.github/agents/revisor.agent.md) | Revisar implementação com pedido, diff e critérios fornecidos | Ler, pesquisar e apontar defeitos com evidência | Editar ou executar comandos; alegar testes sem saída fornecida |
| [dominio-financeiro](../.github/agents/dominio-financeiro.agent.md) | Mudança em valores, preço médio, rentabilidade, câmbio, IR ou DARF | Ler e comparar regras/cálculos com referências independentes | Alterar fórmulas, código ou testes; executar comandos; aprovar sem referência |
| [release-devops](../.github/agents/release-devops.agent.md) | Automação de build, CI ou release no escopo | Revisar; com autorização, editar workflows, scripts de build e CHANGELOG e executar verificações | Deploy, Git de escrita, mudar dependências/permissões ou ocultar falhas |

`tools` restringe ferramentas, não caminhos; `execute` não tem allowlist de comandos.
Escopos descritos no corpo não são isolamento técnico. Revise ações e evidências.
Implementação de produção, segurança, UX e documentação ficam com a sessão principal,
usando as skills pertinentes; não exigem novos perfis.

## Como invocar

No chat do VS Code, escolha o harness Copilot e o perfil no seletor **Agent**.
Anexe os arquivos pertinentes e envie um pedido delimitado. Exemplos:

- **planejador:** “Planeje um filtro por corretora; liste critérios, arquivos e decisões. Não implemente.”
- **testador:** “Com estes critérios aprovados, escreva testes do filtro. Não altere produção nem execute comandos.”
- **revisor:** “Revise este diff contra o pedido e os critérios anexos. Use as saídas de testes fornecidas; não corrija.”
- **dominio-financeiro:** “Compare este cálculo com a referência sintética anexada. Relate divergências; não altere regras.”
- **release-devops:** “Em modo review, compare a CI com os comandos locais. Não edite nem faça deploy ou operações Git de escrita.”

Para autorizar edição por `release-devops`, forneça plano e arquivos explicitamente.
Ao mudar de tarefa, volte à sessão principal; não encadeie agentes entre si.

## Fluxo padrão

1. A sessão principal delimita o pedido e usa o planejador quando necessário.
2. O usuário aprova plano e decisões de contrato, schema, regra ou dependências.
3. O testador pode preparar testes; a sessão principal implementa o plano aprovado.
4. A sessão principal executa verificações locais pertinentes e fornece resultados.
5. O revisor examina pedido, diff e critérios; domínio financeiro entra quando aplicável.
6. Release/DevOps participa quando houver automação ou release no escopo aprovado.
7. Confira a CI; falhas e itens não verificados não se tornam aprovações.
8. A sessão principal integra o trabalho autorizado pelo usuário com `git-workflow`:
   branch própria → commit → push da branch → merge fast-forward e push da `main`.
9. Aprendizado durável pode atualizar as instruções com aprovação, sem ampliar escopo.

A sessão principal é a única orquestradora. Em paralelo, mantenha um dono por arquivo.
Todo perfil entrega objetivo, arquivos, evidências, riscos, não verificado e próximo passo.

## Manutenção e evidências

Execute na raiz, em PowerShell:

```powershell
.\.venv\Scripts\python.exe scripts\sincronizar_skills.py
.\.venv\Scripts\python.exe scripts\validar_skills.py
.\.venv\Scripts\python.exe scripts\validar_agentes.py
.\.venv\Scripts\python.exe -m unittest scripts.test_validar_agentes
```

O validador exige os cinco perfis e rejeita ausentes ou extras, inclusive `.md`.
Para remoções aprovadas, revise as sobras antes de usar `--remover-extras` no sincronizador.
As [avaliações](../avaliacoes/agentes/resultados.md) distinguem o conjunto atual do histórico.
Não comprovam prontidão nem substituem verificar cada perfil no seletor do VS Code.
Formato e invocação: [documentação oficial](https://code.visualstudio.com/docs/agent-customization/custom-agents).
