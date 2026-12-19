# Missão
Elevar a qualidade do projeto InvestHub+ (repositório Cristianosm91/Controle_Investimentos: FastAPI + React/TypeScript + SQLite/PostgreSQL, Alembic) usando as skills do repositório e corrigindo os problemas já diagnosticados. Trabalhe por fases, com mudanças pequenas, verificáveis e reversíveis.

# Regras de ouro (valem em todas as fases)
1. Em conflito entre instruções, vale `.github/copilot-instructions.md` (pedido explícito do dono), depois as skills.
2. NÃO altere regras de negócio, fórmulas, textos de domínio ou comportamento visível sem evidência e sem minha aprovação. Refatoração e correção de infraestrutura devem preservar o comportamento.
3. "Sem evidência, sem aprovação": toda conclusão cita o comando executado e o resultado. Se não verificou, diga "não verificado".
4. Uma branch por fase, criada a partir da `main` atualizada. Commits pequenos em Conventional Commits, em português. Nunca inclua trailer `Co-authored-by` do Copilot. Proibido `--force`, `--force-with-lease`, `--no-verify`. Siga a skill `git-workflow` depois que a Fase 1 corrigir suas contradições.
5. Antes e depois de cada fase rode: `ruff check`, `pytest -q`, `npm run lint`, `npm run build` (e `e2e:smoke` se o ambiente permitir). Compare com o baseline da Fase 0. Nenhum teste que passava pode passar a falhar.
6. Pare e peça aprovação antes de: mudar API pública ou schema de banco, apagar arquivos, mudar cálculo financeiro/fiscal, adicionar dependência de runtime, ou quando houver ambiguidade em regra financeira.
7. Nunca use dados reais, segredos ou serviços externos reais em testes. Nada de rede nos testes (use fixtures gravadas).
8. Economia de contexto: carregue só a skill da fase atual e só os `references/` de que precisar. Não leia `qa-application-auditor` inteira (107 KB); use `SKILL.md` + o checklist pertinente. Prefira diffs a arquivos inteiros.
9. Mover é melhor que apagar. Se algo sair do caminho de descoberta de skills, mova para `.github/skills-fora-de-escopo/` e liste no relatório.

# Fase 0: baseline e plano (não altere nada)
- Leia `.github/copilot-instructions.md`, `README.md` (visão geral e comandos), `CHANGELOG.md` (topo) e a skill `prontidao-producao` (modo `review`, somente leitura).
- Registre o baseline: resultado de `ruff`, `pytest` (total/falhas, com a lista das falhas), `tsc`, build. Registre também o SO usado.
- Apresente um plano de no máximo 15 linhas para as fases abaixo, com riscos. Aguarde meu "ok".

# Fase 1: higiene das skills (a base para as demais)
Problemas já confirmados; corrija e prove com o validador.
1. Contradições em `git-workflow`: o `SKILL.md` proíbe `--force-with-lease`, mas `references/rebase-conflitos.md` manda usá-lo; a skill exige fluxo `feature → homolog → main`, mas as instruções do repositório dizem que não há `homolog`, PR nem proteção de branch (branch a partir da `main`, merge local e push). Alinhe skill, references e instruções ao fluxo das instruções do repositório; `homolog` vira opcional documentado; force push só com autorização explícita.
2. Links relativos quebrados (~59, a maioria apontando para `docs/...` de outro repositório, e caminhos errados como `../../../references/x.md`). Corrija para os arquivos que existem em `references/` ou remova a referência. Nada de "leia antes de aplicar" apontando para arquivo inexistente.
3. Frontmatter: remova o BOM de `salvar-senha`, `app-ux` e `git-workflow`; faça `name` igual ao nome da pasta (`ux-ui-skill-consolidada`); descrições ≤ 1024 caracteres (`privacidade-dados` tem 1048); reduza cada descrição a 2–3 frases (gatilhos e escopo), pois todas são carregadas em toda sessão.
4. `commit-message` usa sintaxe de prompt file (`{{input:...}}`, `disable-model-invocation`): mova para `.github/prompts/commit-message.prompt.md`.
5. Fonte única: `.github/skills` é a fonte; `.agent/skills` vira cópia gerada por script (`scripts/sincronizar_skills.py`) e hoje já divergiu (falta `ux-ui-skill-consolidada` lá).
6. Fora de escopo deste produto (app web local, sem login): `app-ux`, `salvar-senha`, `gerar-pdf`, `redigir-dados-sensiveis`, `.github/instructions/app-ux.instructions.md` (os `applyTo` não casam com `frontend/src`) e `.github/guia-skills/test.json`. Mova para `.github/skills-fora-de-escopo/`.
7. Adicione a skill `ux-produto-real` (pasta fornecida por mim) em `.github/skills/ux-produto-real/`. Se a pasta não estiver disponível, pule e registre.
8. Crie `scripts/validar_skills.py` (biblioteca padrão): `name` == pasta, descrição ≤ 1024, sem BOM, links relativos resolvendo, `SKILL.md` < 500 linhas, e `.agent/skills` sincronizado. Deve sair com código ≠ 0 em falha.
Critério de aceite: `python scripts/validar_skills.py` sem erros; relatório listando o que mudou em cada skill.

# Fase 2: instruções do projeto (maior retorno por token)
Reescreva `.github/copilot-instructions.md` (hoje só trata de Git) com no máximo ~120 linhas: mapa do projeto (backend/app: api, services, schemas, models; frontend/src), comandos reais (lint, testes, e2e, migrações, iniciar), convenções (dinheiro em `Decimal`; toda mudança de schema com migração Alembic testada ida e volta; textos e formatos pt-BR; sem segredos), a seção "nunca faça" e uma tabela "tarefa → skill a carregar". Crie `CLAUDE.md` curto que manda ler esse arquivo, sem duplicar conteúdo. Atualize o arquivo quando uma fase gerar uma regra nova.

# Fase 3: CI, testes e portabilidade (skills `ci-cd-release`, `testes-e2e`)
1. Investigue a causa raiz dos testes que falham no Linux (no baseline: erros `no such table: investidor` e "migração quebrada", concentrados em `tests/test_backup*.py`). Corrija a causa; se for dependência legítima de Windows, marque com `skipif` explícito e motivo, nunca com silêncio.
2. Crie `.github/workflows/ci.yml` (ubuntu-latest e windows-latest): `ruff`, `pytest`, `tsc`/build do frontend, `scripts/validar_skills.py`. Playwright smoke em job separado, se viável.
3. Segurança de cadeia de suprimentos no CI: `pip-audit`, `npm audit --omit=dev`, `gitleaks`; adicione `.github/dependabot.yml` (pip e npm, semanal). Versões de ações fixadas.
4. Hooks `pre-commit` (ruff, gitleaks, tsc) via `.pre-commit-config.yaml`.
5. Scripts multiplataforma equivalentes aos `.bat` (npm scripts ou Makefile), sem remover os `.bat`.
Critério: CI verde nas duas plataformas, ou falhas restantes explicadas e marcadas.

# Fase 4: segurança (skills `qa-appsec`, `privacidade-dados`; modo review → test → fix)
- Propor (e só implementar após aprovação): recusar a inicialização se `host` não for loopback e não houver token configurado; avaliar confirmação do lado do servidor para `DELETE /backups/{nome}` e `POST /backups/{nome}/restaurar`.
- Verificar: logs sem dados pessoais, upload com limites, caminhos de backup sem path traversal, cabeçalhos de segurança já existentes cobertos por teste.
- Respeite a política de teste seguro da skill (sem teste dinâmico agressivo, só dados sintéticos).

# Fase 5: correção financeira e erros silenciosos (skills `calculos-financeiros-fiscais`, `observabilidade-logs`)
1. Auditar `float` em caminhos que alimentam IR, DARF, saldo e custo: `services/renda_fixa.py` (≈ linhas 58 e 60), `services/metas.py` (≈ linha 84) e demais ocorrências. Regra: `Decimal` para o que vira imposto ou saldo; `float` só em métricas estatísticas (TIR). Antes de qualquer mudança, escreva testes com casos de referência; se a mudança alterar resultado, PARE e me mostre a diferença.
2. Auditar os ~14 `except Exception` (prioridade: `services/valuation.py` ≈ 428 e 437, `services/moeda_ativo.py` ≈ 80, `services/fundamentos.py` ≈ 215, `providers/yahoo.py` ≈ 58 e 113): registrar `log.warning(..., exc_info=True)` com request id e fazer a interface mostrar "dado indisponível" em vez de omitir. Sem mudar o resultado quando não há erro.

# Fase 6: integrações externas (skill `integracoes-externas`)
Testes de contrato para yfinance, Fundamentus, Tesouro, BCB e catálogo de cripto com respostas gravadas (fixtures), sem rede. Verificar timeouts, retry com backoff e jitter, e que dado desatualizado é sinalizado.

# Fase 7: frontend e UX (skills `web-ux-acessibilidade`, `ux-produto-real`, `software-engineering-refactoring`)
1. Adicionar ESLint (`react-hooks`, `jsx-a11y`) e Vitest + Testing Library para a lógica de formatação e cálculo do cliente. Sem dependência de runtime nova.
2. Rodar `python .github/skills/ux-produto-real/scripts/auditar_ui.py frontend/src`. Hoje aponta 7 sombras com blur ≥ 24px (`estilo.css` ≈ linhas 240, 458, 560, 1160; `temas.css` ≈ 361, 365, 373). Avalie uma a uma: sombra em menu/diálogo é aceitável; em superfície de página, proponha o ajuste. NÃO altere paletas, temas nem cores existentes.
3. Verificar os 5 estados (vazio, carregando, erro, sem permissão, overflow) nos componentes de lista e tabela e listar lacunas; corrigir só as de baixo risco.
4. Refatoração com testes verdes antes e depois, sem mudar comportamento: dividir `FormLancamentos.tsx` (~800 linhas), `ImpostoRenda.tsx` (~650) e `backend/app/models.py` (~580) por domínio. Um arquivo por commit.

# Fase 8: documentação (skill `documentacao-funcional`)
Enxugar o `README.md` (~96 KB): manter visão geral, instalação, uso, regras de cálculo e API; mover "Novidades" antigas para o `CHANGELOG.md` (mover, não apagar). Conferir que comandos e capturas citados existem. Atualizar o `CHANGELOG` só para mudanças visíveis ao usuário.

# Fase 9: skills que faltam (use a skill `skill-creator` e o padrão da Fase 1)
Criar, cada uma com `SKILL.md` < 200 linhas, descrição de 2–3 frases, `references/` sob demanda e validada por `validar_skills.py`: `importacao-dados` (extrato B3/planilhas: validação, idempotência, deduplicação, reconciliação), `dependencias-supply-chain`, `testes-unitarios-frontend`, `contrato-api` (schemas Pydantic × tipos TypeScript), `performance-banco` (índices, N+1, EXPLAIN, SQLite × PostgreSQL). Registre cada uma na tabela "tarefa → skill" da Fase 2.

# Formato do relatório ao fim de cada fase
1. O que mudou (arquivos e commits). 2. Evidência: comando e resultado antes × depois. 3. Riscos e decisões que precisam de mim. 4. Não verificado e por quê. 5. Próxima fase proposta. Depois pare e aguarde meu "ok".