# Guia de Execução (Dev & Docker)

Guia rápido com os comandos atualizados para subir o **Quest Board** (Frontend React/Bun + Backend Python/FastAPI) via Docker ou em modo de desenvolvimento local, além de migrations, qualidade de código e testes.

## Resumo de portas

| Modo | Serviço | Porta padrão | Variável / Observação |
| --- | --- | --- | --- |
| Docker full-stack (`docker-compose.app.yml`) | Web (`apps/web` preview) | `4000` | `WEB_PORT` |
| Docker full-stack (`docker-compose.app.yml`) | API FastAPI (`apps/api`) | `3000` | `API_PORT` |
| Docker full-stack (`docker-compose.app.yml`) | Postgres | `5444` | `POSTGRES_PORT` |
| Dev local (`docker-compose.yml` + `bun run dev`) | Web (`vite`) | `4000` | — |
| Dev local (`docker-compose.yml` + `bun run dev`) | API (`uvicorn --reload`) | `3000` | — |
| Dev local (`docker-compose.yml`) | Postgres dev | `5442` | Usado por `.env` / `apps/api/.env` |
| Dev local (`docker-compose.yml`) | Postgres test | `5443` | Usado por `apps/api/test.env` |
| Storybook (`apps/web`) | Storybook | `6006` | `bun run --cwd apps/web storybook` |

---

## 1. Rodar tudo via Docker (`docker-compose.app.yml`)

Sobe Postgres (`5444`), aplica automaticamente as migrations Alembic (`uv run alembic upgrade head`) no boot da API, verifica `GET /api/v1/health` e inicia API + Web:

```bash
docker compose -f docker-compose.app.yml up -d --build
```

Para subir em portas alternativas (útil se `3000`/`4000` já estiverem em uso):

```bash
API_PORT=3001 WEB_PORT=4001 POSTGRES_PORT=5444 docker compose -f docker-compose.app.yml up -d --build
```

Depois de subir, popule dados de demonstração (conta `demo@guilda.dev` / `questboard123` + 8 missões):

```bash
python3 scripts/seed_demo.py            # use --force para criar mais; --api <url> para outra porta
```

Comandos úteis da stack Docker:

```bash
docker compose -f docker-compose.app.yml ps
docker compose -f docker-compose.app.yml logs -f api web
docker compose -f docker-compose.app.yml down      # para e remove os containers
docker compose -f docker-compose.app.yml down -v   # também apaga o volume quest_board_app_pgdata
```

URLs padrão após subir:
- **Board (Web):** `http://localhost:4000` (login em `/login` e cadastro em `/register`)
- **API Healthcheck:** `http://localhost:3000/api/v1/health`
- **API Quests:** `http://localhost:3000/api/v1/quests`
- **Calendário:** `http://localhost:4000/calendar`
- **OpenAPI / Docs:** `http://localhost:3000/api/v1/docs`

---

## 2. Rodar em modo desenvolvimento local (hot reload)

> Se a stack do `docker-compose.app.yml` estiver rodando nas portas `3000`/`4000`, pare-a antes com `docker compose -f docker-compose.app.yml down`.

```bash
docker compose up -d --wait                              # sobe os bancos dev (5442) e test (5443)
bun install                                              # instala dependências do frontend
uv sync --directory apps/api                             # instala Python 3.12 + dependências da API
cp .env.sample .env                                      # DATABASE_URL de dev (5442)
cp apps/api/.env.sample apps/api/.env                    # API Python (PORT, DATABASE_URL, JWT_SECRET, CORS)
cp apps/web/.env.sample apps/web/.env                    # VITE_API_URL=http://localhost:3000
bun run migrate                                          # aplica migrations Alembic no banco dev (5442)
bun run migrate:test                                     # aplica migrations Alembic no banco test (5443)
bun run dev                                              # sobe API FastAPI (3000) e Web Vite (4000)
```

### Sem `uv`? Use `pip` + `requirements.txt`

O projeto usa `uv` (`pyproject.toml` + `uv.lock`), mas também há requirements gerados a partir do lock, com versões travadas:

| Arquivo | Conteúdo |
| --- | --- |
| `apps/api/requirements.txt` | dependências de **runtime** da API |
| `apps/api/requirements-dev.txt` | runtime + **dev** (pytest, httpx, ruff…) |

```bash
cd apps/api
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt                      # ou requirements.txt só para rodar
cp .env.sample .env                                      # e defina JWT_SECRET (veja abaixo)
alembic upgrade head
uvicorn quest_api.main:app --reload --port 3000
```

Depois de mudar dependências com `uv add`/`uv remove`, regenere os arquivos (eles **não** são editados à mão):

```bash
cd apps/api
uv export --no-hashes --no-emit-project --no-dev -o requirements.txt
uv export --no-hashes --no-emit-project -o requirements-dev.txt
```

### Segredo do JWT (`JWT_SECRET`)

O valor do `.env.sample` é só um exemplo de desenvolvimento. Gere um segredo próprio (64 caracteres hex, exclusivo deste app) e **nunca o commite** — os `.env` já estão no `.gitignore`:

```bash
echo "JWT_SECRET=$(openssl rand -hex 32)" >> .env             # lido pelo docker-compose.app.yml
echo "JWT_SECRET=$(openssl rand -hex 32)" >> apps/api/.env    # lido pelo `bun run dev`
```

Trocar o segredo invalida as sessões existentes (todos precisam logar de novo). O cookie de sessão dura 7 dias.

Rodar serviços isoladamente a partir da raiz:

```bash
bun run dev:api                        # apenas a API FastAPI (porta 3000)
bun run dev:web                        # apenas o frontend Vite (porta 4000)
bun run --cwd apps/web storybook       # Storybook isolado (porta 6006)
```

---

## 3. Qualidade de código, migrations e testes

```bash
# Lint, formatação e typecheck
bun run lint                # oxlint + oxfmt (web) e ruff check + format (api)
bun run lint:fix            # corrige e formata web + api
bun run typecheck           # tsc -b em apps/web

# Banco de dados (Alembic)
bun run db:generate         # gera nova migration Alembic (autogenerate)
bun run migrate             # aplica migrations no banco dev (5442)
bun run migrate:test        # aplica migrations no banco test (5443)

# Testes
bun run test                # roda lint (pretest), pytest (api) e vitest (web)
bun run test:api            # apenas testes Pytest em apps/api (requer Postgres test em 5443)
bun run test:web            # apenas testes unitários do frontend (Vitest)
bun run test:e2e            # testes E2E com Playwright (apps/web)
```

## 4. Funcionalidades e endpoints (resumo)

| Área | Endpoints principais |
| --- | --- |
| Auth / jogador | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET/PATCH /player/me`, `GET /player/progress` (XP, nível, contagens, streaks e conquistas) |
| Missões | `GET/POST /quests` (filtros `difficulties`, `dueFilter`, `dueFrom`/`dueTo`, `sortBy`), `GET/PATCH/DELETE /quests/{id}` |
| Cemitério | `GET /quests/trash`, `POST /quests/{id}/restore`, `DELETE /quests/{id}/permanent` |
| Etapas e histórico | `POST /quests/{id}/steps`, `PATCH/DELETE /quests/{id}/steps/{stepId}` (`autoCompleteQuest`), `GET /quests/{id}/events` |
| Tempo real (SSE) | `GET /quests/events` — `event: connected`, `quest.*`, `step.changed`, `player.updated`, `pomodoro.completed` |
| Pomodoro | `POST/GET /pomodoro/sessions`, `GET /pomodoro/stats` |

Notas:

- O barramento SSE é **em memória** (um processo): com vários workers, um evento só chega às abas ligadas ao mesmo worker.
- Atalhos de teclado: `N` nova missão, `/` busca, `C` quadro/calendário, `P` Pomodoro, `T` cemitério, `?` ajuda, `Esc` limpar busca.
- Filtros do quadro ficam na URL (`q`, `difficulty`, `tag`, `due`, `sort`).
- Idiomas: `pt-BR` (padrão) e `en-US`, alternados pelas bandeiras 🇧🇷/🇺🇸 no topo (e em `/login`, `/register`); a escolha fica em `localStorage` (`qb:locale`).
- Prazos aceitam data (`dd/mm/aaaa`) e horário opcional (`hh:mm`, em UTC); sem horário o prazo vale até o fim do dia.
- Observabilidade: toda resposta traz `X-Request-ID` e `X-Trace-ID` (a API aceita os do cliente: `X-Request-ID` e `traceparent`); logs em JSON (`LOG_FORMAT=json|text`, padrão `json`) com eventos `http.access` e `domain.audit`; no navegador, `window.__QB_TRACE_LOGS__` guarda as últimas 100 chamadas.
- Os testes E2E (`bun run test:e2e`) sobem o Vite na porta `4000`; pare o container `web` antes (`docker compose -f docker-compose.app.yml stop web`) para não reaproveitar um build antigo.
