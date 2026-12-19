---
name: git-workflow
description: 'Use ao escrever ou validar commits, criar branches, fazer merge/push/MR/PR e definir versão, CHANGELOG e tag. Cobre Conventional Commits, fluxo direto (branch → main por fast-forward) ou com homologação (homolog → main), a proteção da main/homolog feita pelo próprio agente com exceções só após confirmação explícita e a release apenas para mudanças visíveis (feat/fix/perf). Palavras-gatilho: commit, branch, merge, push, MR, PR, homolog, main, versão, semver, tag, changelog, release.'
---

# Git / Fluxo de trabalho

Padrões de commits, branches e versionamento dos projetos.
As regras completas ficam em `references/`.

## Quando usar
- Escrever, gerar ou **validar mensagem de commit** (título e corpo).
- Criar ou **nomear uma branch**.
- Fazer **merge, push ou MR**, inclusive exceções confirmadas para `main`/`homolog`.
- Definir a **próxima versão**, atualizar o **CHANGELOG** e criar a **tag** ao integrar na `main`.

## Fontes de verdade (leia antes de aplicar)
- Commits: [references/commits.md](references/commits.md)
- Branches e fluxos: [references/branches.md](references/branches.md)
- Proteção de `homolog`/`main`: [references/protecao-main.md](references/protecao-main.md)
- Versionamento: [references/versionamento.md](references/versionamento.md)
- Tag / Release: [references/tag-release.md](references/tag-release.md)
- Rebase e conflitos: [references/rebase-conflitos.md](references/rebase-conflitos.md)

As instruções do repositório (`.github/copilot-instructions.md`) prevalecem sobre esta skill
e definem qual fluxo o projeto usa.

## Resumo de bolso
- **Commit:** `tipo(escopo): descrição no imperativo, minúsculas, sem ponto final`
  (tipos: `feat | fix | docs | style | refactor | perf | test | chore | build | ci`).
- **Branches de desenvolvimento:** somente `feature/nome`, `refactor/descricao`,
  `fix/descricao` ou `docs/descricao`.
- **Fluxo direto (padrão):** branch de desenvolvimento a partir da `main` atualizada →
  commits → push da branch → merge local fast-forward na `main` → push normal da `main`.
  Sem `homolog`, MR/PR, aprovações nem proteção na plataforma.
- **Fluxo com homologação (opcional):** branch a partir da `homolog` → MR para `homolog` →
  testes por 2 ou 3 pessoas → MR `homolog` → `main` com no mínimo 2 aprovações.
- Não desenvolver nem commitar diretamente em `main` (nem em `homolog`, quando existir).
- **Versão:** `MAJOR.MINOR.CORREÇÃO` — funcionalidade nova → MINOR; correção → CORREÇÃO;
  mudança grande/incompatível → MAJOR. Merge na `main` com mudança visível ao usuário
  publica uma versão (versão, `CHANGELOG.md` e tag `vX.Y.Z`); merge só de manutenção
  acumula em `[Não lançado]` (ver "Release" abaixo).

## Qual fluxo usar

1. Siga o fluxo definido nas instruções do repositório. Neste repositório vale o
   **fluxo direto**.
2. Use o **fluxo com homologação** somente quando o projeto o adotar (instruções do
   repositório ou branch `homolog` protegida em uso pela equipe). Não crie `homolog`
   por iniciativa própria.
3. Na dúvida sobre qual fluxo vale, pergunte antes de integrar na `main`.

## Regras obrigatórias de fluxo

### Fluxo direto
1. Atualize a `main` (`git fetch` + `git switch main` + `git merge --ff-only origin/main`)
   e crie a branch de desenvolvimento a partir dela; uma branch por tarefa.
2. Faça os commits na branch, rode os testes e a validação do projeto e publique a branch
   (`git push -u origin <branch>`).
3. Integre com merge local **somente fast-forward**: confira
   `git merge-base --is-ancestor origin/main <branch>`, depois `git switch main` e
   `git merge --ff-only <branch>`. Se não for fast-forward, atualize a branch com a `main`
   (merge ou rebase local, ver [references/rebase-conflitos.md](references/rebase-conflitos.md))
   e valide de novo.
4. Publique a `main` com push normal e confira que `main` e `origin/main` apontam para o
   mesmo commit. Se a mudança gerar versão, conclua a release no mesmo ciclo.

### Fluxo com homologação
1. Leia [references/branches.md](references/branches.md) e
   [references/protecao-main.md](references/protecao-main.md) antes de orientar ou executar
   operações de branch/MR.
2. Crie branches de desenvolvimento a partir da `homolog` atualizada. Se a branch remota
   `homolog` não existir, ela só é criada (a partir da `main` atual) e protegida por um
   Maintainer/Owner; não improvise outro destino.
3. Direcione MRs de `feature/`, `refactor/`, `fix/` ou `docs/` para `homolog`. Direcione
   MRs de `homolog` para `main` somente após a homologação; exija pelo menos 2 aprovações
   no MR para `main`. No merge na `main`, faça a release conforme a seção "Release".
4. Se o desenvolvedor solicitar explicitamente outro destino ou desvio do fluxo, informe a
   regra que será contornada e o risco, e peça confirmação explícita antes de criar/alterar
   o MR, executar o merge local ou fazer push normal (protocolo abaixo).

## Plataforma: GitLab ou GitHub

As regras desta skill valem para as duas plataformas. Identifique a plataforma pelo remoto
(`git remote -v`) e use o termo equivalente — os guias em `references/` usam a
nomenclatura do GitLab:

| GitLab | GitHub |
|---|---|
| Merge Request (MR) | Pull Request (PR) |
| Protected branches (`Allowed to push/merge`) | Branch protection rules / Rulesets |
| Approvals mínimos no MR | Required approvals / required reviews |
| Maintainer / Owner | Maintain / Admin |
| `.gitlab-ci.yml` | `.github/workflows/*.yml` (GitHub Actions) |
| Release (release-cli) | Release (`gh release create`) |
| `CI_COMMIT_BRANCH` | `GITHUB_REF_NAME` |

Neste documento, "MR" significa MR ou PR, e "plataforma" significa GitLab ou GitHub. Para o
pipeline e as verificações obrigatórias antes do merge, use a skill `ci-cd-release`.

## Proteção no clone (feita pelo agente)

Não há hook local: **esta skill é a proteção**. Ao executar operações Git:

1. Nunca faça commit de desenvolvimento diretamente em `main`/`homolog`. Recuse `master`
   como destino.
2. Antes de qualquer push, confira a branch atual e o destino. Para `main`/`homolog`,
   obtenha a ref remota atual (`git fetch`) e verifique que o push é fast-forward
   (`git merge-base --is-ancestor <remoto> <local>`).
3. Nunca use `--force`, `--all`, `--mirror` ou `--no-verify`. `--force-with-lease` só é
   permitido com autorização explícita do usuário para aquela operação (por exemplo, após
   rebase de uma branch de desenvolvimento própria e não compartilhada) e nunca em
   `main`/`homolog`.
4. Não crie/exclua branches protegidas nem mova, recrie ou exclua tags publicadas sem
   autorização separada.
5. Se o projeto ainda tiver `core.hooksPath` apontando para o antigo `hooks/`
   (`Regras/hooks` ou `guia-skills/hooks`), informe e, com autorização, remova com
   `git config --local --unset core.hooksPath`, preservando hooks personalizados.
6. Relate se a proteção na plataforma (GitLab/GitHub) foi verificada ou permanece
   não verificada. Não peça credenciais nem altere permissões na plataforma.

## Protocolo de exceção confirmada

Vale para qualquer operação fora do fluxo do projeto: no fluxo com homologação, merge
local, push ou MR envolvendo `homolog`/`main` fora do caminho padrão; em qualquer fluxo,
commit direto na `main`, rebase de branch publicada, `--force-with-lease`, exclusão de
branch ou mudança de tag. No fluxo direto, o merge local fast-forward e o push normal da
`main` descritos acima **são** o caminho padrão e não exigem este protocolo.

1. Diferencie **MR para main**, **merge local na main** e **push para main**.
   Um pedido inicial como "faça merge na main" não é a confirmação do aviso.
   Esclareça a modalidade se estiver ambígua.
2. Antes de agir, apresente repositório, origem, destino, remoto (se houver),
   operação e etapas ignoradas (homologação, aprovações), com os riscos.
   Use a ferramenta de perguntas para obter confirmação explícita após o aviso.
3. A confirmação vale apenas para as operações discriminadas. Pode cobrir merge
   local + push normal se ambos forem descritos; não vale para outras branches,
   outro remoto, novas alterações ou operações futuras. Uma confirmação vigente
   não deve ser pedida repetidamente sem mudança de escopo.
4. Confira o estado do clone, as referências atuais e os testes relevantes antes
   de executar. Não inclua alterações locais alheias. Se o escopo mudar, informe
   a mudança e obtenha nova confirmação. Não invente testes/aprovações.
5. Para push normal confirmado, publique somente o SHA revisado na ref confirmada
   (`git push <remoto> <sha>:refs/heads/<branch>`), apenas se continuar
   fast-forward em relação à ref remota atual. Não persista a autorização.
6. Confirmação de merge/push **não autoriza force-push, rebase, reset destrutivo,
   reescrita de histórico, exclusão de branch nem mudança de proteção**. Essas
   operações exigem avaliação e autorização separadas.
7. A confirmação não concede permissões na plataforma. Se o servidor recusar, pare,
   informe a rejeição e ofereça MR ou atuação de alguém autorizado. Não tente
   contornar, pedir credenciais nem assumir acesso aos administradores.
8. Verifique o resultado e diferencie merge local, push aceito e MR integrado.
   Não diga que a `main` remota mudou se apenas o merge local foi concluído.

## Release: versão, CHANGELOG e tag
Gera versão o merge na `main` (fluxo direto, MR aprovado ou exceção confirmada) que traga
mudança visível ao usuário: `feat`, `fix`, `perf` ou `BREAKING CHANGE`. Merges só de
manutenção (`docs`, `test`, `refactor`, `chore`, `ci`, `build`, `style`) não geram versão:
o que for relevante ao usuário fica em `## [Não lançado]` e sai na próxima release.

1. **Versão:** defina `X.Y.Z` pelas mudanças desde a última tag (`git log vA.B.C..HEAD`):
   `feat` → MINOR, só `fix`/`perf` → CORREÇÃO, incompatível → MAJOR.
2. **Fonte da versão:** atualize todos os pontos que a declaram (ex.: `__version__`
   no backend e `package.json`/`package-lock.json` com
   `npm version X.Y.Z --no-git-tag-version`) e procure a versão antiga no repositório
   para não deixar nenhum ponto para trás.
3. **CHANGELOG:** mova o conteúdo de `## [Não lançado]` para `## [X.Y.Z] - AAAA-MM-DD`,
   deixe `[Não lançado]` vazio e atualize os links de comparação do rodapé
   (`[Não lançado]: …/compare/vX.Y.Z...HEAD` e `[X.Y.Z]: …/compare/vA.B.C...vX.Y.Z`).
   Atualize também o selo/“Novidades da versão” do README, se existirem.
4. **Commit:** `docs(release): prepara a versão X.Y.Z` em uma branch `docs/release-vX-Y-Z`
   (ou na própria branch da mudança), validado pelos testes do projeto e integrado à `main`.
5. **Tag:** depois que a `main` remota contém o commit da release, crie a tag anotada
   nesse commit e publique-a:
   `git tag -a vX.Y.Z <sha-da-main> -m "Release X.Y.Z"` e `git push origin vX.Y.Z`.
   Confira com `git ls-remote --tags origin vX.Y.Z`.

Regras:
- A tag é criada no próprio ciclo do merge na `main`; não depende de nenhuma etapa posterior.
- A tag deve apontar para um commit contido na `main` (`git merge-base --is-ancestor vX.Y.Z main`).
- Ao pedir a confirmação de um merge/push na `main` fora do fluxo, inclua no escopo
  apresentado a atualização de versão/CHANGELOG e a criação/publicação da tag; uma vez
  confirmado, conclua as três etapas sem deixar a tag pendente.
- Nunca mova, recrie ou exclua uma tag já publicada sem autorização separada.
- A Release na plataforma (GitHub/GitLab) é opcional e usa a seção do CHANGELOG como notas.
- Nunca declare testes, aprovações ou publicações que não foram executados/confirmados.

## Procedimento
1. Identifique a tarefa (commit, branch/merge/push/MR ou versão).
2. Abra o documento correspondente em `references/`.
3. Para branch/merge/push/MR, identifique o fluxo do projeto, confira o destino e
   aplique as regras de confirmação de exceções acima.
4. Aplique o padrão e valide contra os exemplos do guia.

## Mensagens de commit (detalhe)

### Regras obrigatórias
- Título: `tipo(escopo): descrição curta` — sem escopo: `tipo: descrição curta`.
- Em minúsculas (exceto siglas técnicas), sem ponto final, até ~72 caracteres.
- Verbo no presente: "adiciona", "corrige", "remove", "ajusta".
- Corpo opcional em bullets curtos; evite textos genéricos como "ajustes".
- É proibido atribuir coautoria ao Copilot em qualquer operação ou artefato Git:
  commits (inclusive squash e merge commits), merges, mensagens ou trailers,
  PRs/MRs, releases, tags e demais registros. Não adicione, preserve nem sugira
  essa atribuição em metadados, descrições ou textos relacionados.
- Tipo extra além dos do resumo: `revert` (reversão de commit).
- Escopo curto e estável (ex.: `relatorio`, `parser`, `build`, `logs`, `io`).
- Quebra de compatibilidade: no corpo, `BREAKING CHANGE: <impacto objetivo>`.

### Saída esperada
1. Uma versão em uma linha.
2. Uma versão completa com corpo (quando fizer sentido).

```text
feat(relatorio): adiciona feedback de progresso no console

- mostra andamento por servidor no formato [x/y]
- exibe resumo final com totais de avisos e erros
```

### Checklist antes de responder
- O tipo condiz com a mudança? O escopo é consistente com o módulo alterado?
- A descrição está específica e curta, sem ponto final?
- O corpo está objetivo e sem repetição?
