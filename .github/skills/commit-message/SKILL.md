---
name: commit-message
description: Gera mensagens de commit no padrão Conventional Commits, compatíveis com o changelog.
---
# Gerar mensagem de commit

Use a skill `git-workflow` e gere a mensagem com base no resumo da mudança fornecido pelo usuário. Se não houver resumo, solicite-o antes de gerar. Escopo e tipo são opcionais; quando ausentes, escolha-os conforme a mudança descrita.

## Regras
- Escolha o tipo que descreve a mudança real e mantenha a mensagem compatível
  com o changelog: feat = Adicionado; fix/perf = Corrigido;
  refactor/chore/style = Alterado quando relevante ao usuário;
  feat! ou BREAKING CHANGE = Alterado com nota de incompatibilidade.
- Nunca adicione o trailer `Co-authored-by: Copilot` à mensagem de commit.
- Não diga nem sugira que testes foram executados, aprovados, que houve
  homologação, aprovação de pessoas ou release se isso não estiver informado
  explicitamente no resumo.
- A mensagem descreve o commit, não certifica que o fluxo de desenvolvimento,
  homologação ou produção foi concluído. Consulte git-workflow para
  orientação sobre branches e integração na `main`.

## Formato da resposta
1. Uma versão em uma linha.
2. Uma versão completa com corpo em bullets curtos (quando fizer sentido).
3. Uma alternativa curta caso eu queira título ainda mais objetivo.
