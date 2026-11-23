# Quest Board — Frontend

Aplicação web React/Vite do Quest Board: quadro de missões, calendário, Pomodoro e autenticação, consumindo a
API REST de `apps/api`. Construída sobre o template React Web interno da Taqtile (design system e convenções),
sem as partes de GraphQL/Firebase do template.

## Stack

- [Vite](https://vite.dev/), [React 19](https://react.dev/) e [TypeScript](https://www.typescriptlang.org/)
- [React Router 7](https://reactrouter.com/) — rotas `/login`, `/register`, `/` (quadro) e `/calendar`
- [Tailwind CSS v4](https://tailwindcss.com/) + `tailwind-variants` — estilos de componentes antigos; as telas novas usam classes em `src/assets/css`
- [Zod](https://zod.dev/) — validação das respostas da API; [date-fns](https://date-fns.org/) — datas e locales
- [Radix UI Dialog](https://www.radix-ui.com/) — modais e drawers acessíveis
- `src/atomic/` — design system Atomic Design da Taqtile (Button, inputs, Typography, Modal, Grid…)
- [Vitest](https://vitest.dev/) + Testing Library — testes unitários e de componentes; [Playwright](https://playwright.dev/) — E2E
- [Storybook](https://storybook.js.org/) — desenvolvimento isolado de componentes

## Setup

Siga o [`README.md`](README.md#how-to-run-the-project) (ele instala as dependências com `bun install` e cria
`apps/web/.env` a partir do sample). O arquivo aponta o app para a API:

```bash
# apps/web/.env
VITE_API_URL=http://localhost:3000
```

## Executando

```bash
bun run dev                      # na raiz: API (3000) + web (4000) juntos
bun run dev:web                  # na raiz: só o frontend, em http://localhost:4000
bun run --cwd apps/web storybook # Storybook em http://localhost:6006
```

O frontend sozinho só faz sentido com a API no ar; sem ela o quadro mostra um erro de conexão.

## Testes e qualidade

```bash
bun run test:web                 # Vitest (na raiz)
bun run test:e2e                 # Playwright (na raiz) — sobe o Vite na porta 4000
bun run typecheck                # tsc -b
bun run lint                     # oxlint + oxfmt (web) e ruff (api)
```

> O E2E reaproveita o que estiver na porta `4000`. Se a stack Docker estiver no ar, pare o `web` antes
> (`docker compose -f docker-compose.app.yml stop web`), senão o teste roda contra um build antigo.

`src/atomic/` e `.storybook/` ficam fora do lint/format: são código do template da Taqtile, mantido como veio.

## Arquitetura

Camadas em `apps/web/src/`, cada uma com seu alias de path (`@atomic`, `@components`, `@core`, `@data`,
`@domain`, `@assets`):

- **`atomic/`** — design system: componentes de UI puros, sem regra de negócio.
- **`core/`** — infraestrutura transversal:
  `http/` (cliente `fetch` com cookies, `X-Request-ID`/`traceparent`, `ApiError` com `requestId`),
  `auth/`, `i18n/` (dicionários `pt-BR`/`en-US` e `useI18n`), `realtime/` (SSE), `pomodoro/`, `toast/`,
  `telemetry/` (buffer de diagnóstico em `window.__QB_TRACE_LOGS__`) e `theme/`.
- **`domain/`** — `model/` (tipos) e casos de uso em hooks (`quests/`, `player/`, `calendar/`) que cuidam de loading/erro.
- **`data/`** — datasources REST e schemas Zod que validam cada resposta.
- **`components/`** — telas e componentes: `quests/` (quadro, cards, modais, drawers de detalhe e cemitério),
  `calendar/`, `pomodoro/`, `layout/` (AppShell), `auth/` e `common/` (toasts, markdown seguro, seletor de idioma).
- **`assets/css/`** — design tokens (`_color.css`, `_constants.css`) e as classes das telas novas (`_calendar.css`,
  `_pomodoro.css`, `_drawer.css`…), todas com suporte a dark mode e responsivas.

## Funcionalidades

- **Quadro** em 3 colunas (Pergaminhos Novos / Em Jornada / Lendas Concluídas) com paginação por coluna,
  busca, filtros (dificuldade, prazo, tag) e ordenação; os filtros ficam na URL. Mover por arrastar, por botões
  ou pelo teclado, com atualização otimista e rollback em caso de erro.
- **HUD** com XP e nível vindos do servidor, ofensiva (streak) e conquistas.
- **Detalhes da missão**: Markdown seguro (sem `dangerouslySetInnerHTML`), etapas, histórico e edição rápida de prazo/horário.
- **Cemitério** com restauração, exclusão permanente e toast "Desfazer".
- **Calendário** mensal com arrastar e soltar (inclui a área "Sem prazo") e criação de missão por dia.
- **Pomodoro** persistente entre rotas, vinculado a uma missão, com sessões salvas no servidor.
- **Tempo real** por SSE, **idiomas** (🇧🇷/🇺🇸), **tema claro/escuro**, **atalhos de teclado** (`?` mostra a lista) e layout responsivo.
