# Quest Board — Taqtile Challenge

## About

This project is a fullstack Quest Board application (Python/FastAPI backend API + React frontend) with a fantasy RPG theme: quests, each with a difficulty and an XP reward. The challenge was to complete the missing pieces, connecting both layers; everything that was built beyond the TODOs and bonuses is listed in [Beyond the challenge](#beyond-the-challenge).

The main purpose of this challenge is not to evaluate your prior knowledge of any specific framework, but to show us how you solve a problem, how you study for it, and how you use AI tools as part of your workflow.

Think of this challenge as your first task working at Taqtile: what you deliver here is what we would expect from your work in a real project given the same constraints.

## TODOs

- [x] Clone this repository and push it, with its full commit history, to a new **private** repository under your own GitHub account (see [Setting up your copy](#setting-up-your-copy)). Do not push commits or open pull requests against this repository — your work happens entirely in your own copy.
- [x] **Quest difficulty** — every quest is currently created with the `normal` difficulty. Let the user choose the difficulty (`easy`, `normal` or `high`) when creating a quest: add it to the creation form and make `POST /quests` accept it. The XP reward already follows from the difficulty.
- [x] **Quest editing** — quests can't be changed after they are created, and moving a quest to the next column only changes the board in the browser, so progress is lost on reload. Add a `PATCH /quests/:id` endpoint that partially updates a quest — any of its `title`, `description`, `difficulty` and `status` — and wire the frontend to it: moving a quest between columns should persist its status, and the user should be able to edit a quest's fields from the board.
- [x] **Player progress** — the XP bar at the top of the board never changes: it always shows "0 / 100 XP" and level 1. Make it reflect the player's progress: the total XP is the sum of the XP rewards of resolved quests, every 100 XP is a new level, and the bar shows the progress within the current level. It should update as soon as a quest is resolved, without reloading the page.
- [x] Fill in [`REFERENCES.md`](REFERENCES.md).

## Bonus (optional)

Only after the TODOs are done. Pick any of these, in any order: one bonus done well counts more than several half-done, and none of them makes up for an unfinished TODO. Mention in your commits which ones you did.

- [x] **Remove a quest** — add a `DELETE /quests/:id` endpoint and a remove action on the card, with a confirmation step. The database already has a `deletedAt` column: use it so the quest is hidden, not erased.
- [x] **Search** — add a search field to the board that filters quests by title, backed by a `search` query parameter on `GET /quests`.
- [x] **Due date** — let the user set an optional due date when creating or editing a quest, and highlight quests that are past due. This needs a new column and a database migration.
- [x] **Drag and drop** — let the user move quests between columns by dragging the card, saving the new status through `PATCH /quests/:id`.
- [x] **Optimistic update** — when a quest moves to another column, update the board right away instead of waiting for the server, and move it back with an error message if the request fails.
- [x] **Level up** — give each level a title (for example Recruit, Adventurer, Hero) shown next to the player's name instead of the fixed "Recruta", and celebrate with a message or animation when the player reaches a new level.
- [x] **Filter by difficulty** — let the user show only quests of one or more difficulties (easy, normal, high) on the board.
- [x] **Sort by XP** — let the user sort the quests inside each column by XP reward, highest or lowest first.
- [x] **Duplicate a quest** — add an action on the card that creates a copy of the quest, ready to be edited.
- [x] **Tags** — let the user add free-form tags to a quest and filter the board by them. This needs a new table, its relation to quests and a database migration.
- [x] **Accessibility** — make it possible to use the board with the keyboard only, including moving quests between columns, with a visible focus and screen readers announcing the changes.
- [x] **Error and loading states** — handle what happens off the happy path: a React error boundary so a crash doesn't blank the page, and clear loading and empty states on the board.
- [x] **Dark mode** — add a toggle that switches the board between light and dark themes. The design system already has dark mode tokens to build on.
- [x] **End-to-end test** — write a browser test (for example with Playwright) covering the main flow: create a quest, move it to the last column and see the XP bar go up.
- [x] **Continuous integration** — add a GitHub Actions workflow that runs lint, typecheck and tests on every push to your repository.

## Prerequisites

Install these before you start:

- [Git](https://git-scm.com/downloads)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine with the Compose plugin), **running** while you work: the databases run in containers
- [Bun](https://bun.com/docs/installation) **1.4.0**, the version pinned in `.bun-version`: it runs the frontend tooling and the root scripts
- [uv](https://docs.astral.sh/uv/getting-started/installation/): installs Python 3.12 and the API dependencies (no `uv`? use `pip install -r apps/api/requirements-dev.txt`, see [`BACKEND.md`](BACKEND.md))

The project uses the ports **5442** and **5443** (local dev/test databases), **5444** (full-stack Docker database in `docker-compose.app.yml`), **3000** (API) and **4000** (web app). Make sure nothing else is using them.

## Setting up your copy

Your copy must keep this repository's commits, with your work added on top of them. So clone it with `git` — don't download it as a ZIP, which drops the history — and don't use GitHub's Fork button: a fork of a public repository can't be private.

```bash
git clone https://github.com/indigotech/taq-quest-board-challenge.git
cd taq-quest-board-challenge
# Create an empty private repository on GitHub (no README, .gitignore or license), then:
git remote set-url origin https://github.com/<your-user>/<your-repository>.git
git push -u origin main
```

## General guidelines

Your solution does not need to be visually polished — we care more about how you approached the problem than about pixel-perfect UI.

Please do *not* share your final code with classmates or ask others for the solution to this challenge. You are more than welcome to send us any doubts, discuss possible approaches with colleagues, and share interesting references with each other.

Send us your final solution as a link to your private GitHub repository, shared with us. Email [carreiras@taqtile.com.br](mailto:carreiras@taqtile.com.br) to ask which GitHub accounts to give access to.

Complete the [`REFERENCES.md`](REFERENCES.md) file with the references you used to complete the challenge. A solution without references will be considered incomplete.

## Tips

- Think about what the API should do with invalid or missing fields — on creation and on a partial update — before implementing it.
- Test the endpoint independently (e.g. with `curl` or an HTTP client) before wiring it up to the frontend — it's easier to isolate bugs that way.

## How to run the project

From the repository root, choose one of the two modes (see [`readme-dev.md`](readme-dev.md) for the full command reference, custom ports, migrations, lint, typecheck, and test commands):

### Option A — Full stack with Docker

Starts Postgres (`5444`), applies the Alembic migrations automatically, builds and serves the API (`3000`) and the web app (`4000`):

```bash
docker compose -f docker-compose.app.yml up -d --build --wait
```

To use your own JWT signing secret (recommended; any 32+ character value works) put it in the root `.env`, which Docker Compose reads and git ignores:

```bash
echo "JWT_SECRET=$(openssl rand -hex 32)" >> .env
```

To stop and remove the containers:

```bash
docker compose -f docker-compose.app.yml down        # add -v to also erase the database volume
```

### Option B — Local development (hot reload)

```bash
docker compose up -d --wait                              # start the dev and test databases
bun install                                              # install the frontend dependencies
uv sync --directory apps/api                             # install Python 3.12 and the API dependencies
cp .env.sample .env                                      # database URL
cp apps/api/.env.sample apps/api/.env                    # API settings (set your own JWT_SECRET)
cp apps/web/.env.sample apps/web/.env                    # API URL for the web app
bun run migrate                                          # create the tables in the dev database
bun run migrate:test                                     # create the tables in the test database
bun run dev                                              # start the API and the web app
```

Then open the board at [http://localhost:4000](http://localhost:4000) (create an account at `/register`). The API answers at [http://localhost:3000/api/v1/health](http://localhost:3000/api/v1/health), and its docs are at [http://localhost:3000/api/v1/docs](http://localhost:3000/api/v1/docs).

Optional demo data (a ready account `demo@guilda.dev` / `questboard123` with sample quests):

```bash
python3 scripts/seed_demo.py
```

To run the tests: `bun run test` (pytest + Vitest) and `bun run test:e2e` (Playwright). More details on each side:

- **Dev & Docker commands** — full command reference, custom ports, and test commands in [`readme-dev.md`](readme-dev.md).
- **Backend** — FastAPI REST API + PostgreSQL (`apps/api`): environment variables, endpoints, testing and architecture in [`BACKEND.md`](BACKEND.md).
- **Frontend** — React/Vite web app (`apps/web`): running it alone, testing, Storybook and architecture in [`FRONTEND.md`](FRONTEND.md).

## Beyond the challenge

After the TODOs and bonuses the project grew into a multi-user application:

- **Multi-user accounts** — register/login with an Argon2id-hashed password and an `HttpOnly` JWT session cookie (7 days); every quest, step, event and session is scoped to its owner. The JWT secret is per deployment (`JWT_SECRET`).
- **Server-side progress** — `GET /player/progress` (XP, level, counts per status, overdue count, streaks and achievements), per-column pagination (**Load more**), deadline filters and sorting.
- **Graveyard** — soft-deleted quests can be listed, restored (with an **Undo** toast) or deleted permanently.
- **Quest steps and timeline** — a checklist per quest (optionally completing the quest on the last step), a detail drawer with safe Markdown and a localized history of every change.
- **Achievements, streaks, URL filters and keyboard shortcuts** — filters live in the URL (`?q=&difficulty=&tag=&due=&sort=`); shortcuts are `N`, `/`, `C`, `P`, `T`, `?` and `Esc`.
- **Real-time sync** — Server-Sent Events keep several tabs/devices in sync without reloading.
- **Calendar and Pomodoro** — monthly calendar with drag and drop (including an "Unscheduled" dropzone) and a Pomodoro timer whose sessions are stored in the database.
- **Due time** — deadlines accept an optional `hh:mm` besides the date.
- **Internationalization** — Portuguese (default) and English, switched by the 🇧🇷/🇺🇸 flags.
- **Responsive and themed** — layouts from 320px to desktop, plus a warm "tavern" dark theme.
- **Observability** — `X-Request-ID`/`traceparent` propagation, `X-Request-ID`/`X-Trace-ID` on every response and structured JSON logs (`http.access`, `domain.audit`).

## What will be evaluated

- Whether the TODOs were solved correctly;
- Code quality and clarity (naming, organization, error handling);
- Tests covering what you build;
- How you commit: small commits with clear messages, following the convention already used in this repository's history;
- How you used AI: whether generated code was tested before being accepted and whether you understand what it does;
- Your ability to explain your decisions during the technical interview.

Good luck! If you have any doubts about the scope, email us at [carreiras@taqtile.com.br](mailto:carreiras@taqtile.com.br).
