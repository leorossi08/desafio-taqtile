import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addQuestStep,
  createQuest,
  deleteQuest,
  getPlayerProgress,
  getQuest,
  listQuestEvents,
  listQuests,
  listTrashedQuests,
  permanentlyDeleteQuest,
  restoreQuest,
  updateQuest,
  updateQuestStep,
  deleteQuestStep,
} from './quests.datasource';

const QUEST_RESPONSE = {
  id: 'q_1',
  title: 'Enfrentar o dragão',
  description: 'Derrote a besta',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  tags: [],
  createdAt: '2026-01-01T00:00:00.000Z',
};

function mockFetchOnce(body: unknown) {
  const response = { ok: true, status: 200, json: async () => body } as Response;
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('listQuests', () => {
  it('requests /quests with no query string when no params are given', async () => {
    mockFetchOnce({
      nodes: [QUEST_RESPONSE],
      count: 1,
      pageInfo: { limit: 10, offset: 0, hasNextPage: false, hasPreviousPage: false },
    });

    await listQuests();

    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/v1\/quests$/), expect.anything());
  });

  it('builds the query string from status/limit/offset', async () => {
    mockFetchOnce({
      nodes: [],
      count: 0,
      pageInfo: { limit: 5, offset: 10, hasNextPage: false, hasPreviousPage: false },
    });

    await listQuests({ status: 'open', limit: 5, offset: 10 });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/quests\?status=open&limit=5&offset=10$/),
      expect.anything(),
    );
  });

  it('builds the query string including search parameter', async () => {
    mockFetchOnce({
      nodes: [],
      count: 0,
      pageInfo: { limit: 10, offset: 0, hasNextPage: false, hasPreviousPage: false },
    });

    await listQuests({ search: 'dragão', limit: 10 });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/quests\?search=drag%C3%A3o&limit=10$/),
      expect.anything(),
    );
  });

  it('builds the query string including tag parameter', async () => {
    mockFetchOnce({
      nodes: [],
      count: 0,
      pageInfo: { limit: 10, offset: 0, hasNextPage: false, hasPreviousPage: false },
    });

    await listQuests({ tag: 'frontend', limit: 10 });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/quests\?tag=frontend&limit=10$/),
      expect.anything(),
    );
  });

  it('throws when the response does not match the Quest schema', async () => {
    mockFetchOnce({
      nodes: [{ ...QUEST_RESPONSE, status: 'not-a-real-status' }],
      count: 1,
      pageInfo: { limit: 10, offset: 0, hasNextPage: false, hasPreviousPage: false },
    });

    await expect(listQuests()).rejects.toThrow();
  });
});

describe('createQuest', () => {
  it('POSTs the input as JSON and returns the parsed quest', async () => {
    mockFetchOnce(QUEST_RESPONSE);

    const result = await createQuest({ title: 'Enfrentar o dragão', description: 'Derrote a besta' });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/quests$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ title: 'Enfrentar o dragão', description: 'Derrote a besta' }),
      }),
    );
    expect(result).toEqual({
      ...QUEST_RESPONSE,
      stepsCount: 0,
      completedStepsCount: 0,
      newlyUnlockedAchievements: [],
    });
  });

  it('POSTs the input with chosen difficulty as JSON and returns the parsed quest', async () => {
    mockFetchOnce({ ...QUEST_RESPONSE, difficulty: 'high', xpReward: 50 });

    const result = await createQuest({
      title: 'Enfrentar o dragão',
      description: 'Derrote a besta',
      difficulty: 'high',
    });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/quests$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          title: 'Enfrentar o dragão',
          description: 'Derrote a besta',
          difficulty: 'high',
        }),
      }),
    );
    expect(result.difficulty).toBe('high');
    expect(result.xpReward).toBe(50);
  });
});

describe('updateQuest', () => {
  it('PATCHes the input as JSON and returns the parsed quest', async () => {
    mockFetchOnce({ ...QUEST_RESPONSE, title: 'Updated Title' });

    const result = await updateQuest('q_1', { title: 'Updated Title' });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/quests\/q_1$/),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ title: 'Updated Title' }),
      }),
    );
    expect(result.title).toBe('Updated Title');
  });
});

describe('deleteQuest', () => {
  it('sends DELETE to /quests/:id', async () => {
    const response = {
      ok: true,
      status: 204,
      json: vi.fn().mockRejectedValue(new SyntaxError('Unexpected end of JSON input')),
    } as unknown as Response;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    await expect(deleteQuest('q_1')).resolves.toBeUndefined();

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/quests\/q_1$/),
      expect.objectContaining({
        method: 'DELETE',
      }),
    );
  });
});

describe('server-side filters, trash and progress', () => {
  it('serializes difficulties, due filter, due range and sort', async () => {
    mockFetchOnce({
      nodes: [],
      count: 0,
      pageInfo: { limit: 20, offset: 0, hasNextPage: false, hasPreviousPage: false },
    });

    await listQuests({
      difficulties: ['easy', 'high'],
      dueFilter: 'overdue',
      dueFrom: '2026-01-01T00:00:00Z',
      dueTo: '2026-02-01T00:00:00Z',
      sortBy: 'due_asc',
    });

    const url = new URL(String(vi.mocked(fetch).mock.calls[0][0]), 'http://x');
    expect(url.searchParams.get('difficulties')).toBe('easy,high');
    expect(url.searchParams.get('dueFilter')).toBe('overdue');
    expect(url.searchParams.get('dueFrom')).toBe('2026-01-01T00:00:00Z');
    expect(url.searchParams.get('dueTo')).toBe('2026-02-01T00:00:00Z');
    expect(url.searchParams.get('sortBy')).toBe('due_asc');
  });

  it('omits default filter values from the query string', async () => {
    mockFetchOnce({
      nodes: [],
      count: 0,
      pageInfo: { limit: 20, offset: 0, hasNextPage: false, hasPreviousPage: false },
    });

    await listQuests({ difficulties: [], dueFilter: 'all', sortBy: 'created_desc' });

    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/v1\/quests$/), expect.anything());
  });

  it('lists the trash', async () => {
    mockFetchOnce({
      nodes: [QUEST_RESPONSE],
      count: 1,
      pageInfo: { limit: 20, offset: 0, hasNextPage: false, hasPreviousPage: false },
    });

    const page = await listTrashedQuests({ limit: 20 });

    expect(page.count).toBe(1);
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/quests\/trash\?limit=20$/), expect.anything());
  });

  it('restores a quest with POST', async () => {
    mockFetchOnce(QUEST_RESPONSE);

    await restoreQuest('q_1');

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/quests\/q_1\/restore$/),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('permanently deletes a quest with DELETE', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 204 } as Response));

    await permanentlyDeleteQuest('q_1');

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/quests\/q_1\/permanent$/),
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('parses the player progress', async () => {
    const progress = {
      totalXp: 270,
      level: 3,
      currentLevelXp: 70,
      progressPercent: 70,
      countsByStatus: { open: 1, inProgress: 2, resolved: 23 },
      overdueCount: 1,
      currentStreakDays: 2,
      longestStreakDays: 5,
      achievements: [{ code: 'first_blood', title: 'Primeira Vitória', description: 'd', unlocked: true }],
    };
    mockFetchOnce(progress);

    expect(await getPlayerProgress()).toEqual(progress);
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/player\/progress$/), expect.anything());
  });
});

describe('quest detail, steps and events', () => {
  it('parses the quest detail with its steps', async () => {
    mockFetchOnce({
      ...QUEST_RESPONSE,
      stepsCount: 1,
      completedStepsCount: 0,
      steps: [{ id: 'qs_1', title: 'A', done: false, position: 0, createdAt: '2026-01-01T00:00:00.000Z' }],
    });

    const detail = await getQuest('q_1');

    expect(detail.steps).toHaveLength(1);
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/quests\/q_1$/), expect.anything());
  });

  it('adds, updates and deletes steps with the right verbs', async () => {
    const detail = { ...QUEST_RESPONSE, steps: [] };
    mockFetchOnce(detail);
    await addQuestStep('q_1', 'A');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/quests\/q_1\/steps$/),
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ title: 'A' }) }),
    );

    mockFetchOnce(detail);
    await updateQuestStep('q_1', 'qs_1', { done: true, autoCompleteQuest: true });
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/quests\/q_1\/steps\/qs_1$/),
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ done: true, autoCompleteQuest: true }) }),
    );

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 204 } as Response));
    await deleteQuestStep('q_1', 'qs_1');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/quests\/q_1\/steps\/qs_1$/),
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('lists the quest events', async () => {
    mockFetchOnce({
      nodes: [{ id: 'qe_1', questId: 'q_1', type: 'created', payload: {}, createdAt: '2026-01-01T00:00:00.000Z' }],
      count: 1,
      pageInfo: { limit: 200, offset: 0, hasNextPage: false, hasPreviousPage: false },
    });

    const events = await listQuestEvents('q_1');

    expect(events[0].type).toBe('created');
  });
});
