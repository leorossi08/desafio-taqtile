import { expect, test } from '@playwright/test';

interface MockQuest {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved';
  difficulty: 'easy' | 'normal' | 'high';
  xpReward: number;
  tags: string[];
  dueDate?: string | null;
  createdAt: string;
}

test.describe('Quest Board - Critical Progression Flow', () => {
  let questsStore: MockQuest[] = [];

  test.beforeEach(async ({ page }) => {
    questsStore = [];

    await page.route('**/api/v1/player/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'p_e2e',
          email: 'hero@guilda.dev',
          displayName: 'Aldric',
          avatarIcon: 'shield',
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
      });
    });

    await page.route('**/api/v1/player/progress', async route => {
      const resolved = questsStore.filter(q => q.status === 'resolved');
      const totalXp = resolved.reduce((sum, q) => sum + q.xpReward, 0);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalXp,
          level: Math.floor(totalXp / 100) + 1,
          currentLevelXp: totalXp % 100,
          progressPercent: totalXp % 100,
          countsByStatus: {
            open: questsStore.filter(q => q.status === 'open').length,
            inProgress: questsStore.filter(q => q.status === 'in_progress').length,
            resolved: resolved.length,
          },
          overdueCount: 0,
        }),
      });
    });

    await page.route('**/api/v1/quests**', async route => {
      const method = route.request().method();
      const url = new URL(route.request().url());

      if (method === 'GET' && !url.pathname.match(/\/quests\/[^/]+$/)) {
        const statusFilter = url.searchParams.get('status');
        const nodes = statusFilter ? questsStore.filter(q => q.status === statusFilter) : questsStore;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            nodes,
            count: nodes.length,
            pageInfo: {
              limit: 50,
              offset: 0,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          }),
        });
        return;
      }

      if (method === 'POST') {
        const payload = route.request().postDataJSON();
        const difficulty = payload.difficulty ?? 'normal';
        const xpReward = difficulty === 'high' ? 50 : difficulty === 'easy' ? 10 : 25;

        const newQuest: MockQuest = {
          id: `quest-${Date.now()}`,
          title: payload.title,
          description: payload.description,
          status: 'open',
          difficulty,
          xpReward,
          tags: payload.tags ?? [],
          dueDate: payload.dueDate ?? null,
          createdAt: new Date().toISOString(),
        };

        questsStore.unshift(newQuest);

        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(newQuest),
        });
        return;
      }

      if (method === 'PATCH') {
        const id = url.pathname.split('/').pop();
        const patch = route.request().postDataJSON();
        const questIndex = questsStore.findIndex(q => q.id === id);

        if (questIndex !== -1) {
          const current = questsStore[questIndex];
          const newDifficulty = patch.difficulty ?? current.difficulty;
          const newXpReward =
            patch.difficulty && patch.difficulty !== current.difficulty
              ? newDifficulty === 'high'
                ? 50
                : newDifficulty === 'easy'
                  ? 10
                  : 25
              : current.xpReward;

          const updatedQuest: MockQuest = {
            ...current,
            ...patch,
            difficulty: newDifficulty,
            xpReward: newXpReward,
          };

          questsStore[questIndex] = updatedQuest;

          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(updatedQuest),
          });
          return;
        }

        await route.fulfill({ status: 404 });
        return;
      }

      if (method === 'DELETE') {
        const id = url.pathname.split('/').pop();
        const questIndex = questsStore.findIndex(q => q.id === id);
        if (questIndex !== -1) {
          questsStore.splice(questIndex, 1);
          await route.fulfill({ status: 204 });
          return;
        }
        await route.fulfill({ status: 404 });
        return;
      }

      await route.continue();
    });
  });

  test('completes full quest lifecycle: initial HUD, creation with high difficulty, column transitions, and reactive HUD XP update', async ({
    page,
  }) => {
    // 1. Carregamento inicial do Quest Board com verificação do HUD (Nível 1, 0 XP)
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Quadro da Guilda' })).toBeVisible();

    const hudTitle = page.getByText(/Recruta da Guilda Taqtile · Nível 1/i);
    await expect(hudTitle).toBeVisible();

    const hudXpLabel = page.getByText('0 / 100 XP');
    await expect(hudXpLabel).toBeVisible();

    const progressBar = page.getByRole('progressbar', { name: 'Experiência até o próximo nível' });
    await expect(progressBar).toBeVisible();
    await expect(progressBar).toHaveAttribute('aria-valuenow', '0');

    // 2. Criação de uma nova quest escolhendo título, descrição e dificuldade (high = 50 XP)
    await page.getByRole('button', { name: 'Nova missão' }).click();

    await expect(page.getByRole('heading', { name: 'Nova missão' })).toBeVisible();

    await page.getByLabel('Título da missão').fill('Derrotar o Dragão de Obsidiana');
    await page
      .getByLabel('Descrição')
      .fill('Uma temível fera alada ameaça o vilarejo das montanhas. Traga o coração da criatura.');
    await page.getByLabel('Dificuldade').selectOption('high');

    await page.getByRole('button', { name: 'Publicar missão' }).click();

    // Asserção: card criado na primeira coluna "Pergaminhos Novos" com dificuldade Difícil e 50 XP
    const openColumn = page.getByRole('region', { name: 'Pergaminhos Novos' });
    const questCard = openColumn.locator('article', { hasText: 'Derrotar o Dragão de Obsidiana' });
    await expect(questCard).toBeVisible();
    await expect(questCard.getByText('Difícil')).toBeVisible();
    await expect(questCard.getByText('50 XP')).toBeVisible();

    // 3. Movimentação do card criado até a coluna final ("Lendas Concluídas")
    // Transição 1: de "Pergaminhos Novos" para "Em Jornada"
    const advanceToInProgressBtn = questCard.getByRole('button', { name: 'Aceitar missão' });
    await advanceToInProgressBtn.click();

    const inProgressColumn = page.getByRole('region', { name: 'Em Jornada' });
    const inProgressCard = inProgressColumn.locator('article', { hasText: 'Derrotar o Dragão de Obsidiana' });
    await expect(inProgressCard).toBeVisible();

    // Transição 2: de "Em Jornada" para "Lendas Concluídas"
    const advanceToResolvedBtn = inProgressCard.getByRole('button', { name: 'Selar a vitória' });
    await advanceToResolvedBtn.click();

    const resolvedColumn = page.getByRole('region', { name: 'Lendas Concluídas' });
    const resolvedCard = resolvedColumn.locator('article', { hasText: 'Derrotar o Dragão de Obsidiana' });
    await expect(resolvedCard).toBeVisible();
    await expect(resolvedCard.getByText('Cantada pelos bardos')).toBeVisible();

    // 4. Asserção de que o HUD reage imediatamente ao término da quest, somando os pontos e atualizando a barra de progresso
    await expect(page.getByText('50 / 100 XP')).toBeVisible();
    await expect(progressBar).toHaveAttribute('aria-valuenow', '50');
    await expect(page.getByText(/Recruta da Guilda Taqtile · Nível 1/i)).toBeVisible();
  });

  test('triggers animated Level Up celebration modal and updates RPG rank title upon reaching 100 XP', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByText(/Recruta da Guilda Taqtile · Nível 1/i)).toBeVisible();

    // Cria primeira missão de 50 XP (high)
    await page.getByRole('button', { name: 'Nova missão' }).click();
    await page.getByLabel('Título da missão').fill('Missão Preliminar');
    await page.getByLabel('Descrição').fill('Primeiro grande desafio para acumular honra.');
    await page.getByLabel('Dificuldade').selectOption('high');
    await page.getByRole('button', { name: 'Publicar missão' }).click();

    // Move primeira missão para concluída (50 XP)
    const card1 = page
      .getByRole('region', { name: 'Pergaminhos Novos' })
      .locator('article', { hasText: 'Missão Preliminar' });
    await card1.getByRole('button', { name: 'Aceitar missão' }).click();
    const inProgressCard1 = page
      .getByRole('region', { name: 'Em Jornada' })
      .locator('article', { hasText: 'Missão Preliminar' });
    await inProgressCard1.getByRole('button', { name: 'Selar a vitória' }).click();

    await expect(page.getByText('50 / 100 XP')).toBeVisible();

    // Cria segunda missão de 50 XP (high)
    await page.getByRole('button', { name: 'Nova missão' }).click();
    await page.getByLabel('Título da missão').fill('Batalha Decisiva');
    await page.getByLabel('Descrição').fill('Segundo desafio para atingir 100 XP e subir de nível.');
    await page.getByLabel('Dificuldade').selectOption('high');
    await page.getByRole('button', { name: 'Publicar missão' }).click();

    // Move segunda missão para concluída (50 + 50 = 100 XP -> Level Up!)
    const card2 = page
      .getByRole('region', { name: 'Pergaminhos Novos' })
      .locator('article', { hasText: 'Batalha Decisiva' });
    await card2.getByRole('button', { name: 'Aceitar missão' }).click();
    const inProgressCard2 = page
      .getByRole('region', { name: 'Em Jornada' })
      .locator('article', { hasText: 'Batalha Decisiva' });
    await inProgressCard2.getByRole('button', { name: 'Selar a vitória' }).click();

    // Modal de celebração Level Up deve surgir na tela
    const levelUpHeading = page.getByRole('heading', { name: 'Subiu de Nível!' });
    await expect(levelUpHeading).toBeVisible();
    await expect(page.getByText('Nível 2 Alcançado!')).toBeVisible();
    await expect(page.getByText('Título: Aventureiro')).toBeVisible();

    // Fechar modal de Level Up
    await page.getByRole('button', { name: 'Continuar Jornada' }).click();
    await expect(levelUpHeading).not.toBeVisible();

    // O HUD do jogador deve exibir o novo título dinâmico de RPG e progresso zerado no nível 2
    await expect(page.getByText(/Aventureiro da Guilda Taqtile · Nível 2/i)).toBeVisible();
    await expect(page.getByText('0 / 100 XP')).toBeVisible();
    const progressBar = page.getByRole('progressbar', { name: 'Experiência até o próximo nível' });
    await expect(progressBar).toHaveAttribute('aria-valuenow', '0');
  });

  test('redirects unauthenticated users to /login and enters the board after login', async ({ page }) => {
    await page.unroute('**/api/v1/player/me');
    await page.route('**/api/v1/player/me', async route => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ errors: [{ code: 'AUTH_02', message: 'Sessão expirada ou não autenticada.' }] }),
      });
    });
    await page.route('**/api/v1/auth/login', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'p_e2e',
          email: 'hero@guilda.dev',
          displayName: 'Aldric',
          avatarIcon: 'shield',
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
      });
    });

    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Entrar na Taverna' })).toBeVisible();

    await page.getByLabel('E-mail').fill('hero@guilda.dev');
    await page.getByLabel('Senha', { exact: true }).fill('secret-password');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Quadro da Guilda' })).toBeVisible();
  });
});
