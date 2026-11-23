# Quest Board — Backend

REST API do Quest Board em **Python 3.12 + FastAPI**, com PostgreSQL, autenticação multiusuário por cookie JWT,
tempo real via Server-Sent Events e logs estruturados. Código em [`apps/api`](apps/api).

## Stack

- [FastAPI](https://fastapi.tiangolo.com/) + [Uvicorn](https://www.uvicorn.org/) — HTTP
- [SQLAlchemy 2.0](https://docs.sqlalchemy.org/) (async, `asyncpg`) + [Alembic](https://alembic.sqlalchemy.org/) — ORM e migrations
- [Pydantic v2](https://docs.pydantic.dev/) — validação (contrato JSON em camelCase)
- [PyJWT](https://pyjwt.readthedocs.io/) + [pwdlib](https://github.com/frankie567/pwdlib) (Argon2id) — sessão e senhas
- [uv](https://docs.astral.sh/uv/) — gerenciador de pacotes; [Ruff](https://docs.astral.sh/ruff/) — lint/format; [pytest](https://pytest.org/) — testes

## Setup

Pré-requisitos: Docker, [uv](https://docs.astral.sh/uv/) e Bun 1.4 (os scripts da raiz usam `bun run`).

```bash
docker compose up -d --wait            # Postgres dev (5442) e test (5443)
uv sync --directory apps/api           # Python 3.12 + dependências
cp apps/api/.env.sample apps/api/.env  # e defina um JWT_SECRET próprio (veja abaixo)
bun run migrate                        # Alembic: banco dev
bun run migrate:test                   # Alembic: banco de testes
bun run dev:api                        # http://localhost:3000  (docs em /api/v1/docs)
```

Sem `uv`, use `pip` com os arquivos travados (gerados do `uv.lock`):

```bash
cd apps/api && python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt    # requirements.txt = só runtime
alembic upgrade head && uvicorn quest_api.main:app --reload --port 3000
```

Regenerar os requirements após `uv add`/`uv remove`:

```bash
cd apps/api
uv export --no-hashes --no-emit-project --no-dev -o requirements.txt
uv export --no-hashes --no-emit-project -o requirements-dev.txt
```

### Variáveis de ambiente (`apps/api/.env`)

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://…@localhost:5442/quest_board_dev` | conexão Postgres |
| `JWT_SECRET` | — (**obrigatória**, ≥ 32 chars) | segredo que assina a sessão; gere com `openssl rand -hex 32` |
| `COOKIE_SECURE` | `false` | `true` em HTTPS |
| `CORS_ORIGINS` | `http://localhost:4000` | origens permitidas (separadas por vírgula) |
| `OPEN_API_SCHEMA_VISIBLE` | `false` | expõe `/api/v1/docs` |
| `ERROR_DETAILS_VISIBLE` | `false` | inclui `details` nos erros de validação |
| `LOGGER_LEVEL` / `LOG_FORMAT` | `info` / `json` | nível e formato (`json` ou `text`) dos logs |

## Testes e qualidade

```bash
bun run test:api            # pytest (requer o Postgres de teste em 5443)
bun run lint:api            # ruff check + ruff format --check
bun run lint:fix            # corrige e formata
```

Os testes rodam contra um Postgres real (`apps/api/test.env`) e truncam as tabelas a cada teste.

## Arquitetura

```
apps/api/src/quest_api/
├── main.py            # app, middlewares (trace, headers de segurança, CORS), roteadores
├── config.py          # Settings (pydantic-settings)
├── security.py        # Argon2id, JWT (cookie HttpOnly `qb_session`, 7 dias), get_current_player
├── errors.py          # AppError e formato { errors: [{ code, message, uuid, details? }] }
├── telemetry.py       # X-Request-ID, traceparent, logs http.access e domain.audit
├── db/                # engine/sessão async e modelos
├── schemas/           # contratos Pydantic (CamelModel)
├── services/          # regras de negócio (quests, etapas, eventos, conquistas, progresso, pomodoro)
├── routers/           # rotas HTTP finas que delegam para os services
└── events/            # PlayerEventBus (pub/sub em memória) e stream SSE
```

Regras que valem em todo o código:

- Todo recurso é filtrado por `player.external_id`; recurso de outro jogador responde `404`, nunca `403`.
- Rotas estáticas (`/quests/trash`, `/quests/events`) são declaradas **antes** de `/quests/{quest_id}`.
- Migrations Alembic são idempotentes (`IF NOT EXISTS`); ao criar tabela, inclua-a no `TRUNCATE` de `tests/conftest.py`.

## Endpoints (`/api/v1`)

| Área | Endpoints |
| --- | --- |
| Saúde | `GET /health` |
| Auth / jogador | `POST /auth/register`, `/auth/login`, `/auth/logout` · `GET/PATCH /player/me` · `GET /player/progress` |
| Missões | `GET/POST /quests` (filtros `status`, `search`, `tag`, `difficulties`, `dueFilter`, `dueFrom`, `dueTo`, `sortBy`) · `GET/PATCH/DELETE /quests/{id}` |
| Cemitério | `GET /quests/trash` · `POST /quests/{id}/restore` · `DELETE /quests/{id}/permanent` |
| Etapas e histórico | `POST /quests/{id}/steps` · `PATCH/DELETE /quests/{id}/steps/{stepId}` · `GET /quests/{id}/events` |
| Tempo real | `GET /quests/events` (SSE) |
| Pomodoro | `POST/GET /pomodoro/sessions` · `GET /pomodoro/stats` |

Dificuldade → XP: `easy` 10, `normal` 25, `high` 50; a cada 100 XP o jogador sobe de nível.

## Observabilidade

Toda resposta traz `X-Request-ID` e `X-Trace-ID` (a API reaproveita os enviados pelo cliente via `X-Request-ID` e
`traceparent`). O mesmo `request_id` aparece no corpo dos erros (`errors[0].uuid`) e nos logs JSON, que têm dois
eventos: `http.access` (método, rota, status, `duration_ms`) e `domain.audit` (ação de negócio, jogador, ids).
