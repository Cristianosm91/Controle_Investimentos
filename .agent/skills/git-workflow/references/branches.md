# Guia de Branches

## Objetivo

Este documento define a nomenclatura das branches e os dois fluxos de integração.
O fluxo de cada projeto é definido nas instruções do repositório
(`.github/copilot-instructions.md`); este repositório usa o **fluxo direto**.

```text
Fluxo direto (padrão):          feature/ | refactor/ | fix/ | docs/  →  main
Fluxo com homologação (opcional): feature/ | refactor/ | fix/ | docs/  →  homolog  →  main
                                        desenvolvimento            homologação   produção
```

Em ambos, commits são feitos somente na branch de desenvolvimento. No fluxo direto,
a `main` recebe merge local fast-forward seguido de push normal; no fluxo com
homologação, `homolog` e `main` recebem alterações por Merge Request (MR).

## Branches do fluxo

### Desenvolvimento

Crie uma branch por tarefa, sempre a partir da versão atualizada de `main`
(fluxo direto) ou de `homolog` (fluxo com homologação).
Use somente um destes prefixos:

| Prefixo | Uso | Exemplo |
|---|---|---|
| `feature/` | Nova funcionalidade | `feature/excluir-itens-selecionados` |
| `refactor/` | Reorganização interna sem mudança funcional | `refactor/separar-camada-de-dados` |
| `fix/` | Correção de bug encontrado no desenvolvimento ou na homologação | `fix/corrigir-encerramento-ocorrencias` |
| `docs/` | Somente documentação, como README e guias | `docs/guia-instalacao` |

Não use outros prefixos para branches de desenvolvimento.

### Homologação — `homolog` (somente no fluxo com homologação)

Branch compartilhada que recebe MRs das branches de desenvolvimento. É a etapa
de validação por 2 ou 3 pessoas.

### Produção — `main`

Branch oficial. No fluxo direto, recebe merge local fast-forward das branches de
desenvolvimento; no fluxo com homologação, só recebe MR de `homolog`, depois da
homologação e de pelo menos 2 aprovações no MR. O merge na `main` com mudança
visível ao usuário (`feat`, `fix`, `perf` ou incompatível) publica uma versão:
atualiza a versão e o `CHANGELOG.md` e cria a tag `vX.Y.Z`; merges só de
manutenção acumulam em `[Não lançado]` (ver [tag-release.md](tag-release.md)).

## Fluxo direto (padrão)

### 1. Atualizar `main` e criar a branch da tarefa

```bash
git fetch origin
git switch main
git merge --ff-only origin/main
git switch -c fix/corrigir-totais
```

### 2. Desenvolver, validar e publicar a branch

Faça os commits na branch usando o padrão de [commits.md](commits.md), rode os
testes e a validação do projeto e publique a branch:

```bash
git push -u origin fix/corrigir-totais
```

### 3. Integrar na `main` (somente fast-forward)

```bash
git fetch origin
git merge-base --is-ancestor origin/main fix/corrigir-totais   # precisa ter sucesso
git switch main
git merge --ff-only fix/corrigir-totais
git push origin main
```

Se a verificação falhar (a `main` avançou), atualize a branch com a `main`
(ver [rebase-conflitos.md](rebase-conflitos.md)), valide de novo e repita. Nunca
use force push na `main`. Se a mudança gerar versão, conclua a release no mesmo
ciclo ([tag-release.md](tag-release.md)).

## Fluxo com homologação (opcional)

Use somente quando o projeto adotar `homolog` (instruções do repositório ou
branch `homolog` protegida em uso pela equipe).

### 1. Atualizar `homolog` e criar a branch da tarefa

```bash
git checkout homolog
git pull origin homolog
git checkout -b feature/exportacao-csv
```

Se `homolog` ainda não existir no GitLab, ela deve ser criada a partir da
`main` atual por um Maintainer/Owner e protegida conforme
[protecao-main.md](protecao-main.md). Não crie uma branch `homolog` baseada em
uma cópia desatualizada do projeto.

### 2. Desenvolver e validar

Faça os commits na branch de desenvolvimento usando o padrão de
[commits.md](commits.md). Quem desenvolveu executa os testes pertinentes; antes
do MR, o agente de IA revisa o código em busca de falhas de segurança, erros e
problemas de qualidade. O resultado da revisão não substitui os testes humanos
nem a aprovação do MR.

### 3. Abrir MR de desenvolvimento para `homolog`

Publique a branch e abra o MR com:

```text
feature/exportacao-csv  →  homolog
```

Revise o destino antes de criar o MR. Não abra diretamente para `main`.

### 4. Homologar

Após o merge em `homolog`, 2 ou 3 pessoas testam a aplicação. Registre o
resultado e corrija qualquer falha em uma nova branch de desenvolvimento,
seguindo novamente o fluxo de MR para `homolog`.

### 5. Aprovar para produção

Com a homologação concluída, abra o MR:

```text
homolog  →  main
```

O MR para `main` exige pelo menos 2 aprovações. No merge, se houver mudança
visível ao usuário, atualize a versão e o `CHANGELOG.md` e crie a tag `vX.Y.Z`,
conforme [tag-release.md](tag-release.md).

### 6. Limpar a branch de desenvolvimento

Depois que o MR da branch de desenvolvimento for integrado em `homolog`, exclua
a branch de origem, se ela não for mais necessária. Não exclua `homolog` nem
`main`.

## Exceções ao fluxo

O destino padrão não pode ser alterado por conveniência ou inferência. No fluxo
direto, o merge local fast-forward e o push normal da `main` são o caminho padrão;
exceção é qualquer coisa fora dele (commit direto na `main`, rebase de branch
publicada, force push, exclusão de branch ou mudança de tag). Se o desenvolvedor
pedir explicitamente um fluxo diferente, o agente deve:

1. Informar qual regra será desviada e qual será o destino alternativo.
2. Avisar sobre os riscos de contornar homologação ou produção.
3. Distinguir MR, merge local e push; se o pedido estiver ambíguo, esclarecer.
4. Apresentar repositório, origem, destino, remoto e operações abrangidas e pedir
   confirmação explícita após o aviso, antes de criar/alterar o MR, executar o
   merge local ou fazer push normal.

Sem essa confirmação, mantenha o fluxo padrão. Após confirmação específica,
é permitido MR fora do fluxo, merge local e/ou push normal para `homolog` ou
`main`, somente no escopo apresentado. "Faça merge na main" é o pedido inicial,
não substitui a confirmação após o aviso. Merge e push podem ser confirmados
juntos se ambos forem discriminados. Não repita a pergunta sem mudança de escopo.

Não autoriza commits de desenvolvimento diretamente nessas branches, force-push,
reescrita de histórico, exclusão de branches nem alteração das proteções.
Não persista a exceção. O agente publica somente o push fast-forward para o
remoto/ref/SHAs confirmados; veja [protecao-main.md](protecao-main.md).
Se o servidor rejeitar, pare e informe o bloqueio; ofereça MR ou atuação de
alguém autorizado, sem tentar contorná-lo. Merge local não significa publicação
remota. A exceção não transforma testes ou aprovações pendentes em concluídos.

## O que não fazer

- Não trabalhar nem commitar diretamente em `homolog` ou `main`.
- Não integrar na `main` com merge que não seja fast-forward nem com force push.
- No fluxo com homologação, não abrir MR de uma branch de desenvolvimento
  diretamente para `main`, salvo exceção solicitada explicitamente e confirmada
  após o aviso.
- No fluxo com homologação, não abrir MR de `homolog` para outro destino, salvo
  a mesma exceção.
- Não misturar tarefas independentes na mesma branch.
- Não usar nomes genéricos como `teste`, `alteracoes` ou `nova-versao`.

## Regra de ouro

Fluxo direto (padrão):

```text
Atualiza main
      ↓
Cria feature/ | refactor/ | fix/ | docs/
      ↓
Desenvolve + commita + testa + revisão do agente
      ↓
Push da branch
      ↓
Merge local fast-forward na main + push normal
      ↓
Mudança visível? Versão + CHANGELOG + tag vX.Y.Z
Só manutenção? Fica em [Não lançado]
```

Fluxo com homologação (opcional):

```text
Atualiza homolog
      ↓
Cria feature/ | refactor/ | fix/ | docs/
      ↓
Desenvolve + commita + testa + revisão do agente
      ↓
MR da branch de desenvolvimento para homolog
      ↓
2 ou 3 pessoas homologam
      ↓
MR de homolog para main (mínimo de 2 aprovações)
      ↓
Versão + CHANGELOG + tag vX.Y.Z → produção
```
