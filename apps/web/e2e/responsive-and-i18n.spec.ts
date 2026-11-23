import { expect, test, type Page } from '@playwright/test';

interface MockQuest {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved';
  difficulty: 'easy' | 'normal' | 'high';
  xpReward: number;
  tags: string[];
  dueDate: string | null;
  createdAt: string;
  stepsCount: number;
  completedStepsCount: number;
}

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 667 },
  { name: 'small mobile', width: 320, height: 568 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
];

let quests: MockQuest[] = [];
let createPayloads: Array<Record<string, unknown>> = [];

async function mockApi(page: Page) {
  const base = {
    description: 'Uma descrição razoavelmente longa para exercitar o layout dos cartões em telas estreitas.',
    tags: ['frontend', 'urgente'],
    createdAt: '2026-01-01T00:00:00.000Z',
    stepsCount: 4,
    completedStepsCount: 2,
  };
  quests = [
    {
      ...base,
      id: 'q_1',
      title: 'Derrotar o Dragão de Obsidiana das Montanhas do Norte',
      status: 'open',
      difficulty: 'high',
      xpReward: 50,
      dueDate: null,
    },
    {
      ...base,
      id: 'q_2',
      title: 'Escoltar a caravana',
      status: 'in_progress',
      difficulty: 'normal',
      xpReward: 25,
      dueDate: '2030-05-20T14:30:00.000Z',
    },
    { ...base, id: 'q_3', title: 'Reunir ervas', status: 'resolved', difficulty: 'easy', xpReward: 10, dueDate: null },
  ];
  createPayloads = [];

  await page.route('**/api/v1/player/me', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'p_e2e',
        email: 'hero@guilda.dev',
        displayName: 'Aldric, o Valente Protetor do Reino',
        avatarIcon: 'shield',
        createdAt: '2026-01-01T00:00:00.000Z',
      }),
    }),
  );
  await page.route('**/api/v1/player/progress', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        totalXp: 10,
        level: 1,
        currentLevelXp: 10,
        progressPercent: 10,
        countsByStatus: { open: 1, inProgress: 1, resolved: 1 },
        overdueCount: 0,
        currentStreakDays: 3,
        longestStreakDays: 3,
        achievements: [{ code: 'first_blood', title: 'Primeira Vitória', description: 'd', unlocked: true }],
      }),
    }),
  );
  await page.route('**/api/v1/quests/events', route =>
    route.fulfill({ status: 200, contentType: 'text/event-stream', body: 'event: connected\ndata: {}\n\n' }),
  );
  await page.route('**/api/v1/quests**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.endsWith('/quests/events')) {
      return route.fallback();
    }
    const json = (status: number, body: unknown) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

    if (request.method() === 'POST') {
      const payload = request.postDataJSON();
      createPayloads.push(payload);
      const created: MockQuest = {
        ...base,
        id: `q_new_${createPayloads.length}`,
        title: payload.title,
        description: payload.description,
        status: 'open',
        difficulty: payload.difficulty ?? 'normal',
        xpReward: 25,
        tags: payload.tags ?? [],
        dueDate: payload.dueDate ?? null,
        stepsCount: 0,
        completedStepsCount: 0,
      };
      quests.unshift(created);
      return json(201, created);
    }

    let nodes = quests;
    const status = url.searchParams.get('status');
    if (status) {
      nodes = nodes.filter(item => item.status === status);
    }
    if (url.searchParams.get('dueFilter') === 'no_due_date') {
      nodes = nodes.filter(item => !item.dueDate);
    }
    return json(200, {
      nodes,
      count: nodes.length,
      pageInfo: { limit: 20, offset: 0, hasNextPage: false, hasPreviousPage: false },
    });
  });
}

const hasHorizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test.describe('Responsive layout', () => {
  for (const viewport of VIEWPORTS) {
    test(`board and calendar do not overflow horizontally on ${viewport.name} (${viewport.width}x${viewport.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await mockApi(page);

      await page.goto('/');
      await expect(page.getByText('Escoltar a caravana')).toBeVisible();
      expect(await hasHorizontalOverflow(page), 'board overflows horizontally').toBe(false);

      await page.getByRole('link', { name: 'Calendário' }).click();
      await expect(page).toHaveURL(/\/calendar$/);
      await expect(page.getByRole('complementary', { name: 'Sem prazo' })).toBeVisible();
      expect(await hasHorizontalOverflow(page), 'calendar overflows horizontally').toBe(false);
    });
  }

  test('shows the quick column jump bar only on phones and keeps all columns in the DOM', async ({ page }) => {
    await mockApi(page);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    const jumpBar = page.getByRole('navigation', { name: 'Ir para a coluna' });
    await expect(jumpBar).toBeVisible();
    await expect(page.locator('section[data-status]')).toHaveCount(3);
    await jumpBar.getByRole('button', { name: /Lendas Concluídas/ }).click();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(jumpBar).toBeHidden();
  });

  test('keeps modals inside the viewport on a phone', async ({ page }) => {
    await mockApi(page);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    await page.getByRole('button', { name: 'Nova missão' }).click();
    const box = await page.getByRole('dialog').boundingBox();

    expect(box).not.toBeNull();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(375);
    expect(box?.y).toBeGreaterThanOrEqual(0);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(667);
  });
});

test.describe('Public pages', () => {
  for (const path of ['/login', '/register']) {
    test(`${path} fits a 320px screen and exposes the language flags`, async ({ page }) => {
      await page.route('**/api/v1/player/me', route =>
        route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ errors: [{ code: 'AUTH_02', message: 'x' }] }),
        }),
      );
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(path);

      await expect(page.getByTestId('lang-pt-BR')).toBeVisible();
      await page.getByTestId('lang-en-US').click();
      await expect(page.getByRole('button', { name: path === '/login' ? 'Sign in' : 'Create account' })).toBeVisible();
      expect(await hasHorizontalOverflow(page)).toBe(false);
    });
  }
});

test.describe('Language switch and deadline with time', () => {
  test('switches between Portuguese and English with the flags', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Quadro da Guilda' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');

    await page.getByTestId('lang-en-US').click();
    await expect(page.getByRole('heading', { name: 'Guild Quest Board' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Calendar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'New quest' })).toBeVisible();
    await expect(page.getByText('Due: 05/20/2030 at 14:30')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Guild Quest Board' })).toBeVisible();

    await page.getByTestId('lang-pt-BR').click();
    await expect(page.getByRole('heading', { name: 'Quadro da Guilda' })).toBeVisible();
    await expect(page.getByText('Prazo: 20/05/2030 às 14:30')).toBeVisible();
  });

  test('creates a quest with a deadline date and time', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');

    await page.getByRole('button', { name: 'Nova missão' }).click();
    await page.getByLabel('Título da missão').fill('Reunião com o conselho');
    await page.getByLabel('Descrição').fill('Apresentar o relatório da guilda.');
    await page.getByLabel('Prazo', { exact: true }).fill('31122030');
    await page.getByLabel('Horário do prazo', { exact: true }).fill('1430');
    await page.getByRole('button', { name: 'Publicar missão' }).click();

    await expect.poll(() => createPayloads.length).toBe(1);
    expect(createPayloads[0].dueDate).toBe('2030-12-31T14:30:00.000Z');
    await expect(page.getByText('Prazo: 31/12/2030 às 14:30')).toBeVisible();
  });

  test('blocks an invalid deadline time', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');

    await page.getByRole('button', { name: 'Nova missão' }).click();
    await page.getByLabel('Título da missão').fill('Hora inválida');
    await page.getByLabel('Descrição').fill('Desc');
    await page.getByLabel('Prazo', { exact: true }).fill('31122030');
    await page.getByLabel('Horário do prazo', { exact: true }).fill('2599');
    await page.getByRole('button', { name: 'Publicar missão' }).click();

    await expect(page.getByText('Informe um horário válido no formato hh:mm.')).toBeVisible();
    expect(createPayloads).toHaveLength(0);
  });
});
