import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPomodoroSession, getPomodoroStats } from './pomodoro.datasource';

const mockFetchOnce = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status, json: async () => body } as Response));

afterEach(() => vi.unstubAllGlobals());

describe('pomodoro datasource', () => {
  it('POSTs a finished session, omitting questId when there is none', async () => {
    mockFetchOnce({ id: 'pm_1', mode: 'work', durationSeconds: 1500, questId: null, completedAt: 'x' }, 201);

    const session = await createPomodoroSession({ mode: 'work', durationSeconds: 1500 });

    expect(session.newlyUnlockedAchievements).toEqual([]);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toMatch(/\/pomodoro\/sessions$/);
    expect(init).toEqual(expect.objectContaining({ method: 'POST' }));
    expect(JSON.parse(String(init?.body))).toEqual({ mode: 'work', durationSeconds: 1500 });
  });

  it('sends the linked quest id', async () => {
    mockFetchOnce({ id: 'pm_1', mode: 'work', durationSeconds: 60, questId: 'q_1', completedAt: 'x' }, 201);

    await createPomodoroSession({ mode: 'work', durationSeconds: 60, questId: 'q_1' });

    expect(JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body)).questId).toBe('q_1');
  });

  it('reads the stats', async () => {
    const stats = { completedWorkSessions: 4, totalFocusMinutes: 100, todayWorkSessions: 2, todayFocusMinutes: 50 };
    mockFetchOnce(stats);

    expect(await getPomodoroStats()).toEqual(stats);
  });
});
