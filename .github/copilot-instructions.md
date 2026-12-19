# Instruções do repositório

## Git

- O usuário pede explicitamente: **não incluir** o trailer
  `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>` nem qualquer
  outra atribuição de coautoria ao Copilot em commits (inclusive squash e merge commits),
  merges, tags, releases, PRs/MRs ou demais registros Git.
- Antes de qualquer operação Git (commit, branch, merge, push, PR/MR, tag, versão),
  carregue a skill `git-workflow` e siga as regras dela.
- Para cada tarefa, crie uma nova branch a partir da `main` atualizada; faça commit
  e push nessa branch e depois integre-a na `main` com merge local e push. Este
  projeto não exige `homolog`, MR/PR, aprovações nem proteção de branches.

## Mapa do projeto

- `backend/app/api/`: rotas FastAPI; `services/`: regras e casos de uso;
  `schemas/`: contratos Pydantic; `models.py` e `db.py`: persistência SQLAlchemy;
  `providers/`: integrações de dados externos.
- `backend/alembic/`: migrações; `backend/tests/`: testes de backend e banco.
- `frontend/src/`: aplicação React/TypeScript; `components/`, `pages/` e `tipos/`.
- `scripts/`: sincronização e validação das skills. `.github/` é a fonte de instruções;
  `.agent/` deve ser seu espelho fiel.

## Comandos (PowerShell, na raiz salvo indicação)

| Objetivo | Comando |
|---|---|
| Validação completa antes do commit | `.\lint.bat` |
| Testes backend | `Push-Location backend; ..\.venv\Scripts\python.exe -m pytest -q; Pop-Location` |
| Lint/tipos frontend | `npm --prefix frontend run lint` |
| Build frontend | `npm --prefix frontend run build` |
| E2E smoke / completa | `.\e2e.bat --grep @smoke` / `.\e2e.bat` |
| Validar tipos E2E | `npm --prefix frontend run e2e:tipos` |
| Sincronizar e validar skills | `.\.venv\Scripts\python.exe scripts\sincronizar_skills.py` e depois `.\.venv\Scripts\python.exe scripts\validar_skills.py` |
| Iniciar uso normal / desenvolvimento | `.\iniciar.bat` / `.\dev.bat` |
| Criar migração (em `backend`) | `..\.venv\Scripts\python.exe -m alembic revision --autogenerate -m "descricao"` |
| Aplicar migrações (em `backend`) | `..\.venv\Scripts\python.exe -m alembic upgrade head` |

Para criar uma migração, execute Alembic a partir de `backend` e revise manualmente
o arquivo gerado. Teste upgrade e downgrade em banco descartável; se downgrade
descartar dados ou não for seguro, pare e peça aprovação. E2E usa dados fictícios,
SQLite descartável e bloqueia rede externa; não use dados reais nem serviços externos
reais nos testes. Não rode `lint.bat` simultaneamente com E2E.

## Convenções e limites

- Preserve comportamento, contratos, formatos e regras de negócio. Textos e formatos
  visíveis ao usuário seguem pt-BR e os padrões já existentes.
- Use `Decimal` para valores monetários e evite introduzir conversões para `float`.
  Não altere cálculos financeiros ou fiscais sem evidência e aprovação explícita.
- Toda mudança de schema exige migração Alembic e teste de ida e volta quando seguro;
  valide também drift entre modelos e schema com a suíte do backend.
- Não inclua segredos, credenciais ou dados pessoais em código, fixtures, logs ou commits.
- Antes de editar `.github/`, sincronize `.agent/` com `sincronizar_skills.py` e rode
  `validar_skills.py`; corrija toda divergência ou link quebrado reportado.
- Nunca apague ou mova arquivos, altere API/schema, adicione dependência de runtime
  ou mude regra financeira sem pedir aprovação. Não use `--force`, `--force-with-lease`
  nem `--no-verify`.
- Release: mudanças visíveis (`feat`, `fix`, `perf` ou incompatibilidade) exigem versão,
  CHANGELOG e tag; manutenção acumula em `[Não lançado]`. Siga `git-workflow`.

## Skills por tarefa

Carregue a skill correspondente antes de iniciar trabalho especializado.

| Tarefa | Skill |
|---|---|
| Refatoração, arquitetura ou revisão técnica | `code-refactoring` |
| Cálculos financeiros, fiscais ou arredondamento | `calculos-financeiros-fiscais` |
| Schema, Alembic e migrações | `migracoes-banco` |
| APIs externas, cotações e scraping | `integracoes-externas` |
| Segurança, privacidade ou AppSec | `application-security-review`, `privacidade-dados` |
| Logs, erros ou observabilidade | `observabilidade-logs` |
| Backup, restauração ou integridade | `backup-recuperacao` |
| Estabilidade, carga ou memória | `application-performance-audit` |
| Prontidão para produção | `prontidao-producao` |
| CI/CD, dependências ou release | `ci-cd-release` |
| E2E com Playwright | `testes-e2e` |
| Design e implementação de UI web/mobile | `product-ui-design` |
| Auditoria de acessibilidade e WCAG em SPA | `web-ux-acessibilidade` |
| UI desktop Python ou titlebar | `desktop-app-ux` |
| Documentação funcional | `documentation-review` |
| PDF, credenciais Windows ou redação de screenshots | `gerar-pdf`, `dpapi-password-storage`, `image-data-masking` |
| Git, commits, branches, merge ou tag | `git-workflow` |
