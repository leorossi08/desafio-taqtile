# Registro de Prompts & Metodologia de Uso de IA

Este documento reúne de forma organizada e cronológica todos os prompts utilizados durante o ciclo de desenvolvimento do desafio **Quest Board (Taqtile)**, estruturados por etapa, contexto técnico e critérios de engenharia aplicados.

---

## 📌 Sumário Executivo

A abordagem de uso de Inteligência Artificial seguiu o padrão de **Engenharia Dirigida por Especificação e Testes (Spec- & Test-Driven)**:
1. **Contextualização Arquitetural Prévia:** Alinhamento de padrões Clean Architecture (isolamento entre `api/`, `domain/` e `data/`), contratos de tipos com Zod e convenções do template Taqtile.
2. **Prompts Específicos e Granulares:** Em vez de comandos genéricos, cada solicitação detalhou restrições de negócio, códigos de resposta HTTP esperados (200, 201, 204, 404, 422), schemas de banco com Drizzle ORM e rollback para atualizações otimistas.
3. **Validação e Quality Gates:** Todo código gerado foi acompanhado de suítes de testes automatizados (unitários, integração e E2E Playwright) e validações estáticas (`bun run lint` e `bun run typecheck`) antes de qualquer commit.

---

## 🧭 Fase 1: Análise de Escopo e Planejamento Arquitetural

### Prompt 1.1 — Diagnóstico Inicial do Monorepo e Planejamento
> **Objetivo:** Compreender a estrutura do monorepo Nx, rodar a aplicação no estado original e mapear os requisitos obrigatórios e bônus.

```markdown
[README.md](file:///home/leorossi/Desktop/desafio-taqtile/desafio-taqtile/README.md)
Vamos rodar a aplicação como está agora, entender o projeto e mapear as opções para prosseguir.
```

### Prompt 1.2 — Estruturação do Backlog e Critérios de Aceite
> **Objetivo:** Organizar o roadmap técnico separando os 3 TODOs centrais das 14 atividades bônus opcionais.

```markdown
Aqui estão os TODOs atualizados do projeto, organizados por status, escopo técnico e critérios de aceite:

Status do Setup Inicial:
- Configuração do Repositório & Ambiente:
  - Clonado e configurado para repositório privado.
  - Dependências instaladas (bun install).
  - Containers Docker do Postgres dev (5442) e test (5443) rodando e saudáveis.
  - Migrações aplicadas no banco de dev e de testes (bun run migrate / bun run migrate:test).
  - Todos os 86 testes existentes passando com sucesso.

Os 3 TODOs Obrigatórios (Core do Desafio):
1. Dificuldade da Quest (Quest Difficulty):
   - Backend: Permitir que POST /quests receba o campo difficulty (easy, normal, high). Se não informado, manter 'normal' como padrão. Validar no Zod schema e persistir no banco.
   - Frontend: No modal de criação (CreateQuestModal), adicionar um seletor para que o usuário escolha a dificuldade.
   - Regra de negócio: O cálculo de XP já segue a dificuldade (easy: 10 XP, normal: 25 XP, high: 50 XP).
2. Edição e Persistência de Quests (Quest Editing):
   - Backend: Criar endpoint PATCH /quests/:id aceitando atualização parcial: title, description, difficulty e status (open, in_progress, resolved).
   - Frontend: Conectar botão "Avançar" ao PATCH para persistir status e permitir editar dados diretamente pelo card/modal.
3. Progresso do Jogador (Player Progress):
   - Cálculo de XP: Soma do XP de todas as quests resolved.
   - Nível: Math.floor(totalXp / 100) + 1 e barra de progresso totalXp % 100 reativa sem reload.
```

---

## ⚔️ Fase 2: Implementação dos TODOs Obrigatórios (Core)

### Prompt 2.1 — Contexto de Clean Architecture & Dificuldade da Quest
> **Objetivo:** Fixar o padrão de arquitetura em camadas e implementar o suporte a `difficulty` ponta a ponta.

```markdown
Estamos trabalhando em um monorepo Nx com Bun, Elysia, Drizzle ORM (PostgreSQL) no backend (apps/rest-server) e React 19 com Vite, Tailwind e Atomic Design no frontend (apps/web). 
Leia o BACKEND.md, FRONTEND.md e README.md. 

Siga estritamente a Clean Architecture: 
- api/ (controllers e schemas Zod) e data/ (datasources) dependem de domain/, e nunca se importam diretamente.
- No frontend, use hooks de caso de uso em domain/ e datasources tipados em data/.

Implemente a seleção de dificuldade na criação de quests:
- No backend (apps/rest-server), atualize o schema Zod e o payload de criação de quest para aceitar difficulty opcional (easy, normal, high), defaultando para normal. 
- Garanta que a recompensa de XP continue sendo derivada da dificuldade no domain.
- No frontend (apps/web), adicione a seleção de dificuldade no CreateQuestModal e envie o valor selecionado.
- Atualize os testes unitários do backend e do frontend.
```

### Prompt 2.2 — Endpoint `PATCH /quests/:id`, Persistência e Edição no Frontend
> **Objetivo:** Adicionar endpoint de atualização parcial, recalcular XP sob mudança de dificuldade e integrar com a UI.

```markdown
Faça o commit da feature e implemente o endpoint PATCH /quests/:id e a edição no frontend:

No backend:
- Crie PATCH /quests/:id permitindo atualização parcial dos campos title, description, difficulty e status.
- Se difficulty mudar, recalcule o XP.
- Trate 404 para ID inexistente e 422 para corpo vazio ou campos inválidos.
- Cubra com testes unitários e de integração (`quests.patch.test.ts`).

No frontend:
- Adicione o use-case e o datasource para PATCH /quests/:id.
- Conecte a ação de mover o card entre as colunas para persistir o novo status via PATCH.
- Adicione ação e modal de edição no card de quest permitindo alterar título, descrição e dificuldade.
- Valide os testes de componentes e garanta que o estado permaneça persistido após reload da página.
```

### Prompt 2.3 — Player Progress & Reatividade no HUD
> **Objetivo:** Vincular a barra de progresso do jogador ao somatório de XP das missões concluídas.

```markdown
Implemente o Progresso do Jogador (Player Progress):
- O XP total deve refletir a soma do XP de todas as quests com status 'resolved'.
- Nível: cada 100 XP equivale a um novo nível (Nível = Math.floor(totalXp / 100) + 1).
- Progresso: a barra de XP deve exibir o avanço dentro do nível atual (totalXp % 100) / 100.
- Reatividade imediata: a barra e o nível devem atualizar assim que uma quest for resolvida sem reload.
- Testes unitários para o cálculo de nível e XP no frontend.
```

---

## 🚀 Fase 3: Auditoria Técnica, Bônus Avançados, E2E e CI

### Prompt 3.1 — Auditoria Fullstack e Implementação dos Bônus Restantes
> **Objetivo:** Realizar auditoria nos recursos existentes e implementar testes E2E com Playwright e automação com GitHub Actions.

```markdown
/boost Você é um Engenheiro de Software Fullstack Sênior atuando no desafio técnico Quest Board (Taqtile).
Sua missão é realizar uma auditoria completa no código existente, aplicar correções ou refinamentos arquiteturais se necessário e implementar as atividades bônus restantes, garantindo qualidade máxima:

1. Auditoria e Validação das Funcionalidades Já Implementadas:
   - Dificuldade, Edição/PATCH e Progresso do Jogador.
   - Soft Delete: DELETE /quests/:id usando a coluna deletedAt (não remover a linha fisicamente).
   - Busca por Título: GET /quests?search=... com ilike seguro no Drizzle e debounce no frontend.
   - Drag and Drop com Atualização Otimista: Arrastar cards nativamente com rollback caso a API falhe.
   - Filtros por Dificuldade e Ordenação por XP dentro das colunas.
   - Gamificação: Títulos dinâmicos por nível (Recruta, Aventureiro, etc.) e modal animado de Level Up.
   - Duplicação de Quest pré-preenchida.
   - Dark Mode com hook useTheme e prevenção de flash (FOUC).
   - Acessibilidade (a11y): foco visível, navegação por teclado e aria-live.
   - Migrações Drizzle: dueDate com destaque de atraso e tags (n:n com tabelas tags e quest_tags).

2. Implementação das Atividades Faltantes:
   A. Testes Ponta a Ponta (Playwright E2E):
      - Configurar @playwright/test integrado ao monorepo.
      - Criar suíte completa cobrindo o fluxo crítico: carregamento com HUD zerado, criação de missão de alta dificuldade (50 XP), movimentação até "Lendas Concluídas" e atualização imediata do HUD.
      - Adicionar script test:e2e no package.json.
   B. Integração Contínua (GitHub Actions):
      - Criar .github/workflows/ci.yml rodando em push e pull_request na main.
      - Configurar Bun v1.4.0, provisionar PostgreSQL via Docker Compose, executar migrações de teste e rodar lint, typecheck e testes.

3. Finalização:
   - Atualizar checklist do README.md e documentação de tecnologias no REFERENCES.md.
   - Executar os quality gates: bun run lint, bun run typecheck e bun run test.
```

---

## 🎨 Fase 4: Refinamento Visual, Dark Mode & Acessibilidade

### Prompt 4.1 — Contraste e Identidade Visual no Dark Mode
> **Objetivo:** Corrigir visibilidade e contraste de cards, filtros e badges numéricos no modo escuro.

```markdown
flex flex-wrap items-center gap-x-[28px] gap-y-[20px] rounded-[6px] border px-[22px] py-[16px]

Essa div de filtros no cabeçalho precisa de ajuste em dark mode para manter contraste adequado e legibilidade. 
Adicione fundo escuro contrastante no tema escuro mantendo o light mode intacto.
```

### Prompt 4.2 — Contraste de Badges Numéricos e Ícones
> **Objetivo:** Adequar cores de texto e fundo dos contadores e ícones de calendário em tema escuro.

```markdown
<span class="font-secondary flex h-[28px] min-w-[28px] items-center justify-center rounded-full px-sm text-[13px] font-bold" style="background: var(--color-neutral-strong); color: var(--color-primary-soft);">0</span>

Ajustar contraste dos círculos dos contadores de cards e botões internos nos cards em dark mode.
Ajuste também o ícone de calendário da data limite (due date) para ficar com tom claro e visível no dark mode.
```

---

## 📊 Síntese dos Padrões de Prompting Utilizados

| Critério Avaliado | Aplicação Prática nos Prompts |
| :--- | :--- |
| **Especificidade Técnica** | Menção direta a camadas (`api/`, `domain/`, `data/`), bibliotecas específicas (Elysia, Zod, Drizzle, Playwright) e tipos de retorno. |
| **Tratamento de Exceções** | Exigência explícita de tratamento para 404 (recurso inexistente), 422 (validação de entrada) e rollback de UI em falhas otimistas. |
| **Preocupação com Qualidade** | Solicitação constante de testes unitários, integração e E2E acompanhando cada funcionalidade. |
| **Acessibilidade e UX** | Inclusão de suporte nativo a teclado, atributos WAI-ARIA, `aria-live` e prevenção de FOUC no Dark Mode. |

