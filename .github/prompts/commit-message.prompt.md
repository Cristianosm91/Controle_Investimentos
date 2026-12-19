---
description: Gera mensagens de commit no padrão Conventional Commits, compatíveis com o changelog
---
Use a skill git-workflow e gere a mensagem de commit com base no resumo abaixo.

Resumo da mudança:
${input:resumo:Descreva em 1-3 frases o que mudou no código}

Escopo sugerido (opcional):
${input:escopo:Exemplo api, build, parser, logs}

Tipo sugerido (opcional):
${input:tipo:Exemplo feat, fix, refactor, chore}

Regras:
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

Resposta obrigatória:
1. Uma versão em uma linha.
2. Uma versão completa com corpo em bullets curtos (quando fizer sentido).
3. Uma alternativa curta caso eu queira título ainda mais objetivo.