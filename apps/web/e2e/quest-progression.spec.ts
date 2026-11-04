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

    await page.route('**/api/v1/quests**', async route => {
      const method = route.request().method();
      const url = new URL(route.request().url());

      if (method === 'GET' && !url.pathname.match(/\/quests\/[^/]+$/)) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            nodes: questsStore,
            count: questsStore.length,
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
});
