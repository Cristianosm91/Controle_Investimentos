# Guia — Fluxo de Tag e Release (ligado ao CHANGELOG e ao Versionamento)

## Objetivo

Padronizar como publicamos uma versão: integrar em `main` (direto ou depois de
validar em `homolog`, conforme o fluxo do projeto) → **no merge na `main` com
mudança visível ao usuário**: definir a versão, atualizar a fonte da versão e o
`CHANGELOG.md` e criar a tag `vX.Y.Z` → publicar a Release (opcional).

### Quando há release

| Merge na `main` contém | Resultado |
|---|---|
| `feat`, `fix`, `perf` ou `BREAKING CHANGE` | Nova versão: fonte da versão, `CHANGELOG.md` e tag `vX.Y.Z` no mesmo ciclo |
| Só `docs`, `test`, `refactor`, `chore`, `ci`, `build` ou `style` | Sem versão nem tag; o que for relevante ao usuário fica em `## [Não lançado]` e sai na próxima release |

Este guia conecta três peças:

- [versionamento.md](versionamento.md) — decide qual é a próxima versão.
- [commits.md](commits.md) — os `feat`/`fix` viram as linhas do changelog.
- Este guia — leva a versão do merge na `main` até a Release.

## 1. Definir a próxima versão

Siga a regra de [versionamento.md](versionamento.md) (`MAJOR.MINOR.CORREÇÃO`):

| Mudança na versão | Quando |
|---|---|
| **MAJOR** (`2.0.0`) | Mudança grande / incompatível |
| **MINOR** (`1.3.0`) | Nova funcionalidade (`feat`) |
| **CORREÇÃO** (`1.2.4`) | Correção / ajuste (`fix`, `perf`) |

Atualize também a fonte única da versão no app (`__version__` e, se houver,
`package.json`/`package-lock.json`), no merge para a `main`.

## 2. Atualizar o `CHANGELOG.md`

O changelog é a lista legível das novidades por versão. Seguimos o formato
[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

### 2.1. Estrutura do arquivo

```markdown
# Changelog

Todas as mudanças relevantes deste projeto são documentadas aqui.
O formato segue o Keep a Changelog e o versionamento segue MAJOR.MINOR.CORREÇÃO.

## [Não lançado]

## [1.2.0] - 2026-09-16
### Adicionado
- Exportação de relatório em CSV.

### Corrigido
- Trava do segundo download no app desktop.

### Alterado
- Ícone atualizado para a nova paleta de cores.

## [1.1.0] - 2026-08-30
### Adicionado
- Filtro de logs por horário.
```

Seções possíveis: **Adicionado**, **Alterado**, **Corrigido**, **Removido**,
**Depreciado**, **Segurança**.

### 2.2. Da mensagem de commit para o changelog

Os tipos de [commits.md](commits.md) mapeiam direto:

| Commit | Seção do changelog |
|---|---|
| `feat:` | Adicionado |
| `fix:` / `perf:` | Corrigido |
| `refactor:` / `chore:` / `style:` | Alterado (se relevante ao usuário) |
| `feat!:` / `BREAKING CHANGE:` | Alterado + nota de incompatibilidade |

Dica para levantar o que entrou desde a última tag:

```bash
git log v1.1.0..HEAD --pretty=format:"- %s"
```

## 3. Desenvolver e validar

Desenvolva na branch correspondente à mudança (`feature/`, `refactor/`, `fix/`
ou `docs/`), conforme [branches.md](branches.md). Durante o desenvolvimento,
registre as mudanças em `## [Não lançado]` no `CHANGELOG.md`; a versão só é
definida no merge para a `main`.

**Fluxo direto (padrão):** a branch nasce da `main` atualizada; rode os testes
do projeto, publique a branch e integre-a na `main` por merge local
fast-forward e push normal ([branches.md](branches.md#fluxo-direto-padrão)).

**Fluxo com homologação (opcional):** a branch nasce da `homolog` e segue por MR:

```bash
git checkout homolog
git pull origin homolog
git checkout -b feature/minha-funcionalidade

# Desenvolva, registre em [Não lançado] e faça os commits nesta branch
git add .
git commit -m "feat: adiciona a funcionalidade"

git push origin feature/minha-funcionalidade
# Abra o MR: feature/minha-funcionalidade -> homolog
```

Depois do merge para `homolog`, 2 ou 3 pessoas executam os testes de
homologação. Se forem encontrados problemas, corrija-os em uma nova branch de
desenvolvimento e percorra novamente o fluxo até `homolog`.

## 4. Integrar na `main` e preparar a versão

Integre na `main` conforme o fluxo do projeto: no fluxo direto, merge local
fast-forward e push normal; no fluxo com homologação, MR `homolog` → `main` com
pelo menos **2 aprovações**, depois da homologação. Se o merge trouxer mudança
visível ao usuário (ver "Quando há release"), no mesmo ciclo:

1. Defina `X.Y.Z` (seção 1) a partir do que entrou desde a última tag.
2. Atualize a fonte da versão (`__version__` e, se houver,
   `npm version X.Y.Z --no-git-tag-version`) e procure a versão antiga no
   repositório para não deixar nenhum ponto para trás.
3. No `CHANGELOG.md`, mova `[Não lançado]` para `## [X.Y.Z] - AAAA-MM-DD`,
   deixe `[Não lançado]` vazio e atualize os links de comparação do rodapé.
4. Faça o commit `docs(release): prepara a versão X.Y.Z` (branch
   `docs/release-vX-Y-Z`), rode os testes e integre-o à `main`.

## 5. Criar a tag `vX.Y.Z`

Crie a tag assim que a `main` remota contiver o commit da release, no próprio
ciclo do merge, sem esperar outra etapa:

```bash
git checkout main
git pull

# Tag anotada (recomendada — guarda autor, data e mensagem)
git tag -a v1.2.0 -m "Release 1.2.0"

# Enviar a tag para o remoto
git push origin v1.2.0
```

Conferir:

```bash
git tag
git show v1.2.0
git ls-remote --tags origin v1.2.0
```

Use sempre o prefixo `v` (ex.: `v1.2.0`), conforme
[versionamento.md](versionamento.md). A tag deve apontar para um commit contido
na `main` (`git merge-base --is-ancestor v1.2.0 main`). Não mova, recrie nem
exclua uma tag já publicada sem autorização.

## 6. Publicar a Release (opcional)

A **Release** é a vitrine da tag: título e notas.

### 6.1. Pela interface

1. **Deploy → Releases → New release** (no GitHub: **Releases → Draft a new release**).
2. **Tag name:** selecione `v1.2.0`.
3. **Release title:** `v1.2.0`.
4. **Release notes:** cole a seção correspondente do `CHANGELOG.md`.
5. **Create release**.

### 6.2. Automático via CI (opcional)

Quando houver `.gitlab-ci.yml`, dá para criar a Release automaticamente ao subir
uma tag, usando o `release-cli`:

```yaml
release_job:
  stage: release
  image: registry.gitlab.com/gitlab-org/release-cli:latest
  rules:
    - if: $CI_COMMIT_TAG
  script:
    - echo "Publicando release $CI_COMMIT_TAG"
  release:
    tag_name: $CI_COMMIT_TAG
    description: "Veja o CHANGELOG.md para os detalhes desta versão."
```

## 7. Comunicar

- Avise a equipe sobre a nova versão (canal/e-mail).
- Confirme que o `CHANGELOG.md` na `main` reflete a tag publicada.

## Checklist de release

- [ ] Merge na `main` traz mudança visível ao usuário (senão, sem versão: fica em `[Não lançado]`).
- [ ] Fluxo direto: branch integrada na `main` por merge fast-forward e push normal, com os testes passando.
- [ ] Fluxo com homologação: MR de desenvolvimento integrado em `homolog`, homologação por 2 ou 3 pessoas sem falhas pendentes e MR `homolog` → `main` aprovado por pelo menos 2 pessoas e integrado.
- [ ] Versão decidida conforme [versionamento.md](versionamento.md).
- [ ] Fonte da versão atualizada (`__version__`, `package.json`, …) sem sobras da versão antiga.
- [ ] `CHANGELOG.md` com a nova seção (data + itens), `[Não lançado]` vazio e links atualizados.
- [ ] Commit `docs(release): prepara a versão X.Y.Z` integrado à `main`, com os testes passando.
- [ ] Tag anotada `vX.Y.Z` criada no commit da `main` e enviada (`git push origin vX.Y.Z`).
- [ ] Release publicada com as notas do changelog (opcional).
- [ ] Equipe comunicada.
