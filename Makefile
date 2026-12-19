PYTHON ?= python
NPM ?= npm

.PHONY: verify backend-lint backend-test frontend-lint frontend-build skills e2e e2e-smoke

verify: backend-lint backend-test frontend-lint frontend-build skills

backend-lint:
	cd backend && $(PYTHON) -m ruff check .

backend-test:
	cd backend && $(PYTHON) -m pytest -q

frontend-lint:
	$(NPM) --prefix frontend run lint

frontend-build:
	$(NPM) --prefix frontend run build

skills:
	$(PYTHON) scripts/validar_skills.py

e2e:
	$(NPM) --prefix frontend run e2e

e2e-smoke:
	$(NPM) --prefix frontend run e2e:smoke
