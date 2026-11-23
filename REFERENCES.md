# References

Este documento reúne as referências, bibliotecas, documentações oficiais e ferramentas de inteligência artificial utilizadas no desenvolvimento do desafio Quest Board.

---

## 1. Ferramentas de IA & Assistentes de Código

- **Claude Code (Anthropic) e Antigravity (Google DeepMind)**
  - **Aplicação:** copilotos de pair programming usados para analisar requisitos, planejar cada fase, gerar e revisar código, escrever testes automatizados (unitários, de integração e E2E), refatorar e atualizar a documentação. Todo código gerado foi executado e validado com lint, typecheck e as suítes de teste antes do commit.

---

## 2. Bibliotecas e Tecnologias

### Backend (`apps/api`)

- **[Python 3.12](https://www.python.org/) e [uv](https://docs.astral.sh/uv/)**
  - **Aplicação:** linguagem e gerenciador de pacotes/ambientes (`pyproject.toml` + `uv.lock`; `requirements*.txt` gerados do lock).
- **[FastAPI](https://fastapi.tiangolo.com/) e [Uvicorn](https://www.uvicorn.org/)**
  - **Aplicação:** framework HTTP, injeção de dependências (`get_current_player`, `get_db`), OpenAPI automática, `StreamingResponse` para Server-Sent Events e middlewares (CORS, headers de segurança, rastreabilidade).
- **[SQLAlchemy 2.0 (async)](https://docs.sqlalchemy.org/) e [asyncpg](https://magicstack.github.io/asyncpg/)**
  - **Aplicação:** ORM assíncrono, consultas agregadas de progresso, `CASE` para ordenar por XP, `NULLS LAST`, `INSERT … ON CONFLICT DO NOTHING` e `JSONB`.
- **[Alembic](https://alembic.sqlalchemy.org/)**
  - **Aplicação:** migrations idempotentes (`0001` a `0004`) compatíveis com bancos novos e já existentes.
- **[Pydantic v2](https://docs.pydantic.dev/) e pydantic-settings**
  - **Aplicação:** validação dos contratos HTTP (camelCase) e leitura de configuração por variáveis de ambiente.
- **[PyJWT](https://pyjwt.readthedocs.io/) e [pwdlib (Argon2id)](https://github.com/frankie567/pwdlib)**
  - **Aplicação:** sessão por JWT HS256 em cookie `HttpOnly` e hash de senhas.
- **[PostgreSQL 14](https://www.postgresql.org/)**
  - **Aplicação:** banco relacional em contêineres Docker (dev, teste e stack completa).
- **[pytest](https://pytest.org/), pytest-asyncio e [httpx](https://www.python-httpx.org/)**
  - **Aplicação:** testes de integração contra um Postgres real (`ASGITransport`, `caplog` para logs estruturados).
- **[Ruff](https://docs.astral.sh/ruff/)**
  - **Aplicação:** lint e formatação do código Python.

### Frontend (`apps/web`)

- **[React 19](https://react.dev/) e [TypeScript](https://www.typescriptlang.org/)**
  - **Aplicação:** interface reativa, arquitetura em camadas (`domain/` com casos de uso, `data/` com datasources, `core/` com infraestrutura, `components/`).
- **[Vite](https://vite.dev/) e [React Router 7](https://reactrouter.com/)**
  - **Aplicação:** bundler/dev server e roteamento (`/`, `/calendar`, `/login`, `/register`), incluindo filtros do quadro sincronizados na URL.
- **[Tailwind CSS v4](https://tailwindcss.com/), `tailwind-variants` e design tokens**
  - **Aplicação:** estilização utilitária, classes CSS próprias em `src/assets/css`, dark mode via `.dark` e layout responsivo (320px a desktop).
- **[Zod](https://zod.dev/)**
  - **Aplicação:** validação das respostas da API antes de confiar nos dados.
- **[date-fns](https://date-fns.org/)**
  - **Aplicação:** calendário mensal e datas relativas com locales `pt-BR` e `en-US`.
- **[Radix UI Dialog](https://www.radix-ui.com/primitives/docs/components/dialog)**
  - **Aplicação:** modais e drawers acessíveis (foco, scroll lock, WAI-ARIA).
- **[React Icons](https://react-icons.github.io/react-icons/)**
  - **Aplicação:** ícones de ações, tema e estados vazios.
- **[Vitest](https://vitest.dev/) e [Testing Library](https://testing-library.com/)**
  - **Aplicação:** testes de componentes, hooks e páginas simulando interações reais.
- **[Playwright](https://playwright.dev/)**
  - **Aplicação:** testes E2E com rede simulada (`page.route`): progressão de missões, drawer com etapas, calendário com arrastar e soltar, Pomodoro, troca de idioma, prazo com horário e ausência de overflow horizontal em vários viewports.
- **[Oxlint e Oxfmt](https://oxc.rs/)**
  - **Aplicação:** lint (incluindo regras `jsx-a11y`) e formatação do frontend.
- **[Storybook](https://storybook.js.org/)**
  - **Aplicação:** desenvolvimento isolado dos componentes do design system.

### Infraestrutura e automação

- **[Docker e Docker Compose](https://docs.docker.com/compose/)**
  - **Aplicação:** bancos de dev/teste e stack completa (`docker-compose.app.yml`) com healthchecks.
- **[Bun](https://bun.sh/)**
  - **Aplicação:** scripts da raiz e tooling do frontend.
- **[GitHub Actions](https://github.com/features/actions)**
  - **Aplicação:** CI (`.github/workflows/ci.yml`) que sobe o Postgres, aplica migrations e roda lint, typecheck e testes.

---

## 3. Documentações e Padrões Consultados

- **[FastAPI — Advanced / Custom Response (StreamingResponse)](https://fastapi.tiangolo.com/advanced/custom-response/)** e **[MDN — Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)**: tempo real por SSE (`EventSource`, `withCredentials`, heartbeat e reconexão).
- **[SQLAlchemy — Asyncio extension](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html)** e **[Alembic — Tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html)**: sessões async e migrations.
- **[RFC 7519 — JSON Web Token](https://datatracker.ietf.org/doc/html/rfc7519)** e **[OWASP — Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)**: claims, expiração e cookies `HttpOnly`/`SameSite`.
- **[W3C Trace Context](https://www.w3.org/TR/trace-context/)**: formato do header `traceparent` e correlação com `X-Request-ID`.
- **[MDN — HTML Drag and Drop API](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API)**: arrastar e soltar nativo no quadro e no calendário.
- **[W3C WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)**: navegação por teclado, foco visível e regiões `aria-live`.
- **[MDN — prefers-color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)**: tema do sistema operacional e persistência da escolha.
- **[MDN — Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)**: aviso sonoro do Pomodoro.
- **[Playwright — Network](https://playwright.dev/docs/network)** e **[GitHub Actions — Workflow syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions)**: mocks determinísticos nos E2E e sintaxe do workflow de CI.
