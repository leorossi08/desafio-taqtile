import { expect, test } from '@playwright/test';

interface Step {
  id: string;
  title: string;
  done: boolean;
  position: number;
  createdAt: string;
}

interface Quest {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved';
  difficulty: 'easy' | 'normal' | 'high';
  xpReward: number;
  tags: string[];
  dueDate: string | null;
  createdAt: string;
  steps: Step[];
}

interface Event {
  id: string;
  questId: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

test.describe('Quest detail drawer - steps, auto-complete and timeline', () => {
  let quest: Quest;
  let events: Event[];

  const addEvent = (type: string, payload: Record<string, unknown> = {}) => {
    events.push({ id: `qe_${events.length}`, questId: quest.id, type, payload, createdAt: new Date().toISOString() });
  };
  const summary = () => ({
    ...quest,
    stepsCount: quest.steps.length,
    completedStepsCount: quest.steps.filter(s => s.done).length,
  });

  test.beforeEach(async ({ page }) => {
    quest = {
      id: 'q_detail',
      title: 'Dominar o Grimório',
      description: '# Plano\n\nEstude **todas** as páginas.',
      status: 'open',
      difficulty: 'high',
      xpReward: 50,
      tags: [],
      dueDate: null,
      createdAt: '2026-01-01T12:00:00.000Z',
      steps: [],
    };
    events = [];
    addEvent('created');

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

    await page.route('**/api/v1/player/progress', route => {
      const totalXp = quest.status === 'resolved' ? quest.xpReward : 0;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalXp,
          level: Math.floor(totalXp / 100) + 1,
          currentLevelXp: totalXp % 100,
          progressPercent: totalXp % 100,
          countsByStatus: { open: 0, inProgress: 0, resolved: 0 },
          overdueCount: 0,
        }),
      });
    });

    await page.route('**/api/v1/quests**', async route => {
      const request = route.request();
      const url = new URL(request.url());
      const segments = url.pathname.replace('/api/v1/quests', '').split('/').filter(Boolean);
      const method = request.method();
      const json = (status: number, body: unknown) =>
        route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

      if (segments.length === 0 && method === 'GET') {
        const status = url.searchParams.get('status');
        const nodes = !status || status === quest.status ? [summary()] : [];
        return json(200, {
          nodes,
          count: nodes.length,
          pageInfo: { limit: 20, offset: 0, hasNextPage: false, hasPreviousPage: false },
        });
      }
      if (segments.length === 1 && method === 'GET') {
        return json(200, summary());
      }
      if (segments[1] === 'events') {
        return json(200, {
          nodes: events,
          count: events.length,
          pageInfo: { limit: 200, offset: 0, hasNextPage: false, hasPreviousPage: false },
        });
      }
      if (segments[1] === 'steps' && method === 'POST') {
        const body = request.postDataJSON();
        const step: Step = {
          id: `qs_${quest.steps.length + 1}`,
          title: body.title,
          done: false,
          position: quest.steps.length,
          createdAt: new Date().toISOString(),
        };
        quest.steps.push(step);
        addEvent('step_added', { stepId: step.id, title: step.title });
        return json(201, summary());
      }
      if (segments[1] === 'steps' && method === 'PATCH') {
        const body = request.postDataJSON();
        const step = quest.steps.find(s => s.id === segments[2]);
        if (step && typeof body.done === 'boolean') {
          step.done = body.done;
          addEvent(step.done ? 'step_completed' : 'step_reopened', { stepId: step.id, title: step.title });
          if (step.done && body.autoCompleteQuest && quest.steps.every(s => s.done) && quest.status !== 'resolved') {
            addEvent('status_changed', { from: quest.status, to: 'resolved', auto: true });
            quest.status = 'resolved';
          }
        }
        return json(200, summary());
      }
      return route.continue();
    });
  });

  test('opens the drawer, completes steps with auto-complete and shows history and XP', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('0 / 100 XP')).toBeVisible();

    await page.getByRole('button', { name: 'Abrir detalhes da missão Dominar o Grimório' }).click();

    const drawer = page.getByRole('dialog');
    await expect(drawer.getByRole('heading', { name: 'Dominar o Grimório' })).toBeVisible();
    await expect(drawer.getByText('todas')).toBeVisible();

    for (const title of ['Ler o prefácio', 'Decorar o feitiço']) {
      await drawer.getByLabel('Título da nova etapa').fill(title);
      await drawer.getByRole('button', { name: 'Adicionar etapa' }).click();
      await expect(drawer.getByRole('checkbox', { name: title })).toBeVisible();
    }

    await drawer.getByRole('checkbox', { name: 'Ler o prefácio' }).click();
    await expect(drawer.getByRole('checkbox', { name: 'Ler o prefácio' })).toBeChecked();
    await expect(drawer.getByText('1/2 etapas')).toBeVisible();

    await drawer.getByRole('checkbox', { name: 'Decorar o feitiço' }).click();
    await expect(drawer.getByRole('checkbox', { name: 'Decorar o feitiço' })).toBeChecked();
    await expect(drawer.getByText('2/2 etapas')).toBeVisible();
    await expect(
      drawer.getByText('Movida de Pergaminhos Novos para Lendas Concluídas (todas as etapas concluídas).'),
    ).toBeVisible();
    await expect(drawer.getByText('Etapa "Decorar o feitiço" concluída.')).toBeVisible();
    await expect(drawer.getByText('Missão afixada no quadro.')).toBeVisible();

    await drawer.getByRole('button', { name: 'Fechar detalhes' }).click();
    await expect(page.getByRole('region', { name: 'Lendas Concluídas' }).locator('article')).toContainText(
      'Dominar o Grimório',
    );
    await expect(page.getByText('50 / 100 XP')).toBeVisible();
  });
});
