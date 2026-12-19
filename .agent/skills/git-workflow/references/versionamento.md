# Política de Versionamento

## Objetivo

Estabelecer um padrão simples e fácil de entender para controle de versões da aplicação.

---

# Formato da Versão

Utilizamos o modelo:

```text
MAJOR.MINOR.CORREÇÃO
```

Exemplos:

```text
1.0.0
1.1.0
1.1.1
2.0.0
```

---

# Como Atualizar a Versão

## MAJOR (Primeiro número)

Incrementar quando houver mudanças significativas na aplicação.

Exemplos:

- Reestruturação completa da aplicação.
- Mudanças que exigem nova configuração.
- Alterações incompatíveis com versões anteriores.
- Grandes mudanças arquiteturais.

Exemplo:

```text
1.5.3 → 2.0.0
```

---

## MINOR (Segundo número)

Incrementar quando forem adicionadas novas funcionalidades.

Exemplos:

- Nova tela.
- Novo relatório.
- Novo dashboard.
- Nova integração.
- Nova automação.
- Novo recurso para o usuário.

Exemplo:

```text
1.5.3 → 1.6.0
```

---

## CORREÇÃO (Terceiro número)

Incrementar quando houver ajustes ou correções.

Exemplos:

- Correção de bugs.
- Ajustes visuais.
- Melhorias de desempenho.
- Correções de logs.
- Tratamento de erros.

Exemplo:

```text
1.5.3 → 1.5.4
```

---

# Regra Resumida

```text
Nova funcionalidade = aumenta o segundo número

Correção = aumenta o terceiro número

Mudança grande = aumenta o primeiro número
```

---

# Controle de Versões no Git

Toda versão publicada em produção deve possuir uma tag.

Exemplos:

```text
v1.0.0
v1.1.0
v1.1.1
v1.2.0
```

---

# Registro de Alterações (Changelog)

Toda nova versão deve ser registrada no arquivo:

```text
CHANGELOG.md
```

---

# Publicação de uma versão

A versão publicada é identificada pela tag `vX.Y.Z`. Todo merge na `main` com
mudança visível ao usuário (`feat`, `fix`, `perf` ou `BREAKING CHANGE`) é uma
release. Merges só de manutenção (`docs`, `test`, `refactor`, `chore`, `ci`,
`build`, `style`) não geram versão: o que for relevante fica em
`## [Não lançado]` até a próxima release. Quando há release, no mesmo ciclo:

1. a versão é definida pela regra `MAJOR.MINOR.CORREÇÃO` acima;
2. a fonte da versão é atualizada (`__version__` e, se houver, `package.json`);
3. o `CHANGELOG.md` move `[Não lançado]` para `[X.Y.Z] - AAAA-MM-DD`;
4. a tag anotada `vX.Y.Z` é criada no commit da `main` e enviada ao remoto.

O passo a passo está em [tag-release.md](tag-release.md).

---

# Boas Práticas

Ao integrar uma nova versão na `main`:

- Validar o funcionamento da aplicação.
- Atualizar a versão e o CHANGELOG.md.
- Criar e enviar a tag correspondente no Git.
- Informar a equipe sobre a nova versão.
- Registrar alterações importantes na documentação.

---

# Fluxo Recomendado

```text
Desenvolvimento
      ↓
Testes
      ↓
Homologação
      ↓
Produção
```

---

# Exemplo de Evolução

```text
1.0.0 → Primeira versão
1.1.0 → Nova funcionalidade
1.1.1 → Correção
1.2.0 → Nova funcionalidade
2.0.0 → Grande mudança estrutural
```
