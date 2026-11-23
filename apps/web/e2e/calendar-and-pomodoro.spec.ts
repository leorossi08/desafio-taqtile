import { expect, test } from '@playwright/test';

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
}

const pad = (value: number) => String(value).padStart(2, '0');
/** A day of the current month as yyyy-MM-dd (the calendar always shows the current month on load). */
const dayOfMonth = (day: number) => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(day)}`;
};

test.describe('Calendar and Pomodoro', () => {
  let quests: MockQuest[];
  let sessions: Array<Record<string, unknown>>;

  test.beforeEach(async ({ page }) => {
    const base = {
      description: 'd',
      difficulty: 'normal' as const,
      xpReward: 25,
      tags: [],
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    quests = [
      { ...base, id: 'q_dated', title: 'Missão com prazo', status: 'open', dueDate: `${dayOfMonth(10)}T23:59:59.000Z` },
      { ...base, id: 'q_free', title: 'Missão sem prazo', status: 'open', dueDate: null },
    ];
    sessions = [];

    await page.route('**/api/v1/player/me', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'p_e2e',
          email: 'hero@guilda.dev',
          displayName: 'Aldric',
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
          totalXp: 0,
          level: 1,
          currentLevelXp: 0,
          progressPercent: 0,
          countsByStatus: { open: 2, inProgress: 0, resolved: 0 },
          overdueCount: 0,
          currentStreakDays: 0,
          longestStreakDays: 0,
          achievements: [],
        }),
      }),
    );
    await page.route('**/api/v1/pomodoro/sessions', async route => {
      const body = route.request().postDataJSON();
      sessions.push(body);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          id: `pm_${sessions.length}`,
          ...body,
          completedAt: new Date().toISOString(),
          newlyUnlockedAchievements: [],
        }),
      });
    });
    await page.route('**/api/v1/quests/events', route =>
      route.fulfill({ status: 200, contentType: 'text/event-stream', body: 'event: connected\ndata: {}\n\n' }),
    );
    await page.route('**/api/v1/quests**', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname.endsWith('/quests/events')) {
        return route.fallback();
      }
      const id = url.pathname.split('/').pop();
      const json = (status: number, body: unknown) =>
        route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

      if (request.method() === 'PATCH') {
        const quest = quests.find(item => item.id === id);
        if (!quest) {
          return json(404, { errors: [{ code: 'QST_01', message: 'Missão não encontrada.' }] });
        }
        Object.assign(quest, request.postDataJSON());
        return json(200, quest);
      }

      const params = url.searchParams;
      let nodes = quests;
      if (params.get('status')) {
        nodes = nodes.filter(item => item.status === params.get('status'));
      }
      if (params.get('dueFilter') === 'no_due_date') {
        nodes = nodes.filter(item => !item.dueDate);
      }
      if (params.get('dueFrom') && params.get('dueTo')) {
        const from = params.get('dueFrom') as string;
        const to = params.get('dueTo') as string;
        nodes = nodes.filter(item => item.dueDate && item.dueDate >= from && item.dueDate <= to);
      }
      return json(200, {
        nodes,
        count: nodes.length,
        pageInfo: { limit: 100, offset: 0, hasNextPage: false, hasPreviousPage: false },
      });
    });
  });

  test('navigates to the calendar, drags quests between days and the "Sem prazo" sidebar', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Calendário' }).click();
    await expect(page).toHaveURL(/\/calendar$/);

    const dayCell = (day: number) => page.locator(`[data-date="${dayOfMonth(day)}"]`);
    const sidebar = page.getByRole('complementary', { name: 'Sem prazo' });

    await expect(dayCell(10).getByRole('button', { name: 'Missão com prazo' })).toBeVisible();
    await expect(sidebar.getByRole('button', { name: 'Missão sem prazo' })).toBeVisible();

    // day -> day
    await dayCell(10).getByRole('button', { name: 'Missão com prazo' }).dragTo(dayCell(20));
    await expect(dayCell(20).getByRole('button', { name: 'Missão com prazo' })).toBeVisible();
    await expect.poll(() => quests[0].dueDate).toBe(`${dayOfMonth(20)}T23:59:59.000Z`);

    // sidebar -> day
    await sidebar.getByRole('button', { name: 'Missão sem prazo' }).dragTo(dayCell(12));
    await expect(dayCell(12).getByRole('button', { name: 'Missão sem prazo' })).toBeVisible();
    await expect.poll(() => quests[1].dueDate).toBe(`${dayOfMonth(12)}T23:59:59.000Z`);

    // day -> sidebar (removes the due date)
    await dayCell(20).getByRole('button', { name: 'Missão com prazo' }).dragTo(sidebar);
    await expect(sidebar.getByRole('button', { name: 'Missão com prazo' })).toBeVisible();
    await expect.poll(() => quests[0].dueDate).toBeNull();
  });

  test('keeps the Pomodoro running across routes and a reload lands directly on /calendar', async ({ page }) => {
    await page.goto('/calendar');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.getByRole('button', { name: /Abrir Pomodoro/ }).click();
    const widget = page.getByRole('region', { name: 'Pomodoro' });
    await widget.getByLabel('Missão em foco').selectOption('q_dated');
    await widget.getByRole('button', { name: 'Iniciar', exact: true }).click();
    await expect(widget.getByLabel('Tempo restante')).not.toHaveText('25:00');

    await page.getByRole('link', { name: 'Quadro' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Quadro da Guilda' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Pomodoro' }).getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Pomodoro' }).getByLabel('Tempo restante')).not.toHaveText('25:00');

    await page.getByRole('link', { name: 'Calendário' }).click();
    await page.reload();
    await expect(page).toHaveURL(/\/calendar$/);
    await expect(page.getByRole('complementary', { name: 'Sem prazo' })).toBeVisible();
    expect(sessions).toHaveLength(0); // a cycle is only persisted when it completes
  });
});
