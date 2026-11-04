import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import type { Paginated } from '@repo/core/pagination';
import { clearDatabase, QuestsSeed } from '@repo/db/test';
import { API_PREFIX } from '#api/rest.config.js';
import type { Quest } from '#domain/model/quests.model.js';
import { checkEmptyList, checkPage } from '#test/checkers/checker.test.js';
import { checkQuests } from '#test/checkers/quests.checker.test.js';
import { RequestMaker } from '#test/request-maker.test.js';

describe('GET /quests', () => {
  const endpoint = `${API_PREFIX}/quests`;

  let requestMaker: RequestMaker<Paginated<Quest>>;

  beforeEach(() => {
    requestMaker = new RequestMaker();
  });

  afterEach(async () => {
    await clearDatabase();
  });

  it('should return an empty list when there are no quests', async () => {
    const response = await requestMaker.get({ endpoint });

    checkEmptyList(response.data);
  });

  it('should list quests ordered by newest first', async () => {
    const older = await QuestsSeed.insert({ createdAt: new Date('2026-01-01T00:00:00Z') });
    const newer = await QuestsSeed.insert({ createdAt: new Date('2026-01-02T00:00:00Z') });

    const response = await requestMaker.get({ endpoint });

    expect(response.data.count).toBe(2);
    checkQuests(response.data.nodes, [newer, older]);
  });

  it('should filter quests by status', async () => {
    const openQuest = await QuestsSeed.insert({ status: 'open' });
    await QuestsSeed.insert({ status: 'resolved' });

    const response = await requestMaker.get({ endpoint, query: { status: 'open' } });

    checkQuests(response.data.nodes, [openQuest]);
  });

  it('should paginate results using limit', async () => {
    await QuestsSeed.insertMany([{}, {}, {}]);

    const response = await requestMaker.get({ endpoint, query: { limit: 2 } });

    expect(response.data.nodes).toHaveLength(2);
    expect(response.data.count).toBe(3);
    checkPage(response.data.pageInfo, { limit: 2, hasNextPage: true });
  });

  it('should filter quests by search matching title (case-insensitive)', async () => {
    const dragonQuest = await QuestsSeed.insert({ title: 'Derrotar o Dragão Vermelho' });
    await QuestsSeed.insert({ title: 'Explorar as Catacumbas' });

    const response = await requestMaker.get({ endpoint, query: { search: 'dragão' } });

    expect(response.data.count).toBe(1);
    checkQuests(response.data.nodes, [dragonQuest]);
  });

  it('should safely escape SQL special characters in search', async () => {
    const specialQuest = await QuestsSeed.insert({ title: 'Quest 100% Completa_Final' });
    await QuestsSeed.insert({ title: 'Quest 100 Completa Final' });

    const response = await requestMaker.get({ endpoint, query: { search: '100%' } });

    expect(response.data.count).toBe(1);
    checkQuests(response.data.nodes, [specialQuest]);
  });

  it('should combine search with status filter', async () => {
    const openDragon = await QuestsSeed.insert({ title: 'Enfrentar Dragão', status: 'open' });
    await QuestsSeed.insert({ title: 'Enfrentar Dragão', status: 'resolved' });

    const response = await requestMaker.get({ endpoint, query: { search: 'dragão', status: 'open' } });

    expect(response.data.count).toBe(1);
    checkQuests(response.data.nodes, [openDragon]);
  });

  it('should filter quests by tag', async () => {
    const patchMaker = new RequestMaker<Quest, any>();
    const quest1 = await QuestsSeed.insert({ title: 'Frontend Quest' });
    const quest2 = await QuestsSeed.insert({ title: 'Backend Quest' });

    await patchMaker.patch({
      endpoint: `${API_PREFIX}/quests/${quest1.id}`,
      body: { tags: ['frontend', 'react'] },
    });
    await patchMaker.patch({
      endpoint: `${API_PREFIX}/quests/${quest2.id}`,
      body: { tags: ['backend', 'bun'] },
    });

    const response = await requestMaker.get({ endpoint, query: { tag: 'react' } });

    expect(response.data.count).toBe(1);
    expect(response.data.nodes[0]!.title).toBe('Frontend Quest');
    expect(response.data.nodes[0]!.tags).toEqual(['frontend', 'react']);
  });
});
