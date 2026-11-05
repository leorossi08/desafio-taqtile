# References

Este documento reúne todas as referências, bibliotecas, documentações oficiais e ferramentas de inteligência artificial utilizadas durante o desenvolvimento do desafio Quest Board.

---

## 1. Ferramentas de IA & Assistentes de Código

- **Antigravity / OpenCode (Google DeepMind)**
  - **Aplicação:** Utilizado como copiloto e agente autônomo de pair programming ao longo de todo o ciclo de vida do projeto. Auxiliou na análise de requisitos, elaboração do planejamento de cada funcionalidade, geração de testes automatizados unitários e de integração, refatoração de código aderente à Clean Architecture e execução de migrações Drizzle.
  - **Histórico & Prompts:** O log bruto de telemetria de sessão está registrado em [`.opencode/logs/session.jsonl`](.opencode/logs/session.jsonl). O detalhamento e organização cronológica dos prompts utilizados encontram-se documentados em [`PROMPTS.md`](PROMPTS.md).

---

## 2. Bibliotecas e Tecnologias

### Backend (`apps/rest-server` e `packages/db`)

- **[Bun (v1.4.0)](https://bun.sh/)**
  - **Aplicação:** Runtime JavaScript/TypeScript, gerenciador de pacotes e test runner para o backend e monorepo.
- **[ElysiaJS](https://elysiajs.com/)**
  - **Aplicação:** Framework web backend de alta performance. Utilizado na estruturação de controladores REST (`QuestsController`), tratamento de status HTTP (200, 201, 204, 404, 422, 500) e integração com schemas Zod.
- **[Drizzle ORM & Drizzle Kit](https://orm.drizzle.team/)**
  - **Aplicação:** Mapeamento objeto-relacional tipado e geração de migrações SQL. Utilizado na definição das tabelas `quest`, `tags` e `quest_tags`, deleção em cascata (`onDelete: 'cascade'`), buscas com `ilike`, filtros de paginação e soft delete (`deletedAt IS NULL`).
- **[PostgreSQL (v16)](https://www.postgresql.org/)**
  - **Aplicação:** Banco de dados relacional executado em contêineres Docker para os ambientes de desenvolvimento e testes.
- **[Zod](https://zod.dev/)**
  - **Aplicação:** Validação de schemas e contratos de entrada/saída HTTP (payloads, parâmetros de URL e queries de paginação/busca/filtro).

### Frontend (`apps/web`)

- **[React 19](https://react.dev/)**
  - **Aplicação:** Biblioteca para construção da interface de usuário reativa, utilizando hooks nativos (`useState`, `useEffect`, `useCallback`, `useMemo`, `useRef`) e arquitetura baseada em casos de uso (`domain/`) e fontes de dados (`data/`).
- **[Vite](https://vite.dev/)**
  - **Aplicação:** Bundler e ambiente de desenvolvimento rápido para a aplicação SPA React.
- **[Tailwind CSS](https://tailwindcss.com/) & Design Tokens**
  - **Aplicação:** Estilização utilitária e suporte a design tokens semânticos, viabilizando o Dark Mode via classe `.dark` e tokens customizados de cores e espaçamentos.
- **[React Icons (`react-icons/ri`)](https://react-icons.github.io/react-icons/)**
  - **Aplicação:** Conjunto de ícones vetoriais da biblioteca Remix Icon para navegação acessível via teclado, ações nos cards (duplicar, editar, excluir), alternância de tema e empty states.
- **[Radix UI Dialog](https://www.radix-ui.com/primitives/docs/components/dialog)**
  - **Aplicação:** Primitivas de modal acessíveis com suporte a foco, bloqueio de scroll e acessibilidade WAI-ARIA.
- **[Vitest](https://vitest.dev/) & [@testing-library/react](https://testing-library.com/)**
  - **Aplicação:** Framework de testes e suíte de testes de componentes e páginas frontend, simulando interações de usuário com `@testing-library/user-event`.
- **[Playwright (`@playwright/test`)](https://playwright.dev/)**
  - **Aplicação:** Framework de testes ponta a ponta (End-to-End) em navegador real. Utilizado na suíte de testes e2e cobrindo o fluxo crítico do jogador: carregamento com HUD zerado, criação de missão com alta dificuldade (50 XP), transições de coluna até o estado concluído e verificação imediata da atualização de XP e barra de progresso.
- **[GitHub Actions](https://github.com/features/actions)**
  - **Aplicação:** Plataforma de automação e Integração Contínua (CI). Configuração de workflow declarativo (`.github/workflows/ci.yml`) acionado em push e pull requests para a branch `main`, provisionando PostgreSQL via Docker Compose, configurando o runtime Bun v1.4.0, executando migrações e executando as suítes de lint, typecheck e testes.

---

## 3. Documentações Oficiais Consultadas

- **[Elysia Routing & Validation Docs](https://elysiajs.com/essential/route.html)**: Referência para tipagem de rotas, validação com Zod e responses customizados por código HTTP.
- **[Drizzle ORM Relations & Migrations](https://orm.drizzle.team/docs/migrations)**: Referência para a geração de migrações incrementais (`drizzle-kit generate`), comandos de migração e chaves estrangeiras com deleção em cascata.
- **[MDN Web Docs - HTML Drag and Drop API](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API)**: Referência para a implementação nativa de arrastar e soltar (`draggable`, `dataTransfer`, `onDragStart`, `onDragOver`, `onDrop`).
- **[W3C WAI-ARIA Authoring Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/)**: Padrões de acessibilidade para navegação via teclado, gerenciamento de foco (`focus-visible`), regiões ativas (`aria-live="polite"`) e atributos semânticos para leitores de tela.
- **[MDN Web Docs - prefers-color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)**: Implementação de detecção de preferência de tema do sistema operacional e persistência em `localStorage` com script anti-FOUC.
- **[Playwright Testing Guides & Network Mocking](https://playwright.dev/docs/network)**: Configuração de webServer em monorepos, roteamento e interceptação determinística de requisições (`page.route`) e assertions web-first no Playwright.
- **[GitHub Actions Workflow Syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions)**: Sintaxe de workflows, integração com ações oficiais do Bun (`oven-sh/setup-bun`) e orquestração de serviços com Docker Compose.
