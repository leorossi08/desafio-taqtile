import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { clearDatabase, QuestsSeed } from '@repo/db/test';
import { API_PREFIX } from '#api/rest.config.js';
import type { Quest, UpdateQuestInput } from '#domain/model/quests.model.js';
import { QuestErrors } from '#domain/quests/quests.error.js';
import { checkErrors } from '#test/checkers/checker.test.js';
import { checkQuest } from '#test/checkers/quests.checker.test.js';
import { RequestMaker } from '#test/request-maker.test.js';

describe('PATCH /quests/:id', () => {
  const invalidDataMessage = 'Os dados enviados são inválidos. Por favor, reveja as informações.';
  let requestMaker: RequestMaker<Quest, UpdateQuestInput>;

  beforeEach(() => {
    requestMaker = new RequestMaker();
  });

  afterEach(async () => {
    await clearDatabase();
  });

  it('should partially update title and description', async () => {
    const questDb = await QuestsSeed.insert({
      title: 'Original Title',
      description: 'Original Description',
      status: 'open',
      difficulty: 'normal',
    });

    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      body: { title: 'Updated Title' },
    });

    expect(response.data.title).toBe('Updated Title');
    expect(response.data.description).toBe('Original Description');
    expect(response.data.status).toBe('open');
    expect(response.data.difficulty).toBe('normal');
    expect(response.data.xpReward).toBe(25);
    checkQuest(response.data, { ...questDb, title: 'Updated Title' });
  });

  it('should update status successfully', async () => {
    const questDb = await QuestsSeed.insert({ status: 'open' });

    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      body: { status: 'in_progress' },
    });

    expect(response.data.status).toBe('in_progress');
    checkQuest(response.data, { ...questDb, status: 'in_progress' });
  });

  it('should update difficulty and recalculate xpReward', async () => {
    const questDb = await QuestsSeed.insert({ difficulty: 'easy' });

    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      body: { difficulty: 'high' },
    });

    expect(response.data.difficulty).toBe('high');
    expect(response.data.xpReward).toBe(50);
    checkQuest(response.data, { ...questDb, difficulty: 'high' });
  });

  it('should update dueDate successfully', async () => {
    const questDb = await QuestsSeed.insert();
    const newDueDate = new Date('2026-11-20T10:00:00.000Z');

    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      body: { dueDate: newDueDate.toISOString() as any },
    });

    expect(new Date(response.data.dueDate!)).toEqual(newDueDate);
  });

  it('should update tags successfully', async () => {
    const questDb = await QuestsSeed.insert();

    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      body: { tags: ['bug', 'critical'] },
    });

    expect(response.data.tags).toEqual(['bug', 'critical']);
  });

  it('should give a 404 error if quest does not exist', async () => {
    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/q_missing`,
      body: { title: 'New Title' },
      expectedStatus: 404,
    });

    checkErrors(response, [QuestErrors.NotFound]);
  });

  it('should give a 404 error if quest is soft-deleted', async () => {
    const questDb = await QuestsSeed.insert({ deletedAt: new Date() });

    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      body: { title: 'New Title' },
      expectedStatus: 404,
    });

    checkErrors(response, [QuestErrors.NotFound]);
  });

  it('should give a 422 error if body is empty', async () => {
    const questDb = await QuestsSeed.insert();

    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      body: {} as any,
      expectedStatus: 422,
    });

    checkErrors(response, [
      {
        code: 'VAL_01',
        message: invalidDataMessage,
        details: [{ message: 'Pelo menos um campo deve ser fornecido para atualização.' }],
      },
    ]);
  });

  it('should give a 422 error if difficulty is invalid', async () => {
    const questDb = await QuestsSeed.insert();

    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      body: { difficulty: 'legendary' } as any,
      expectedStatus: 422,
    });

    checkErrors(response, [
      {
        code: 'VAL_01',
        message: invalidDataMessage,
      },
    ]);
  });

  it('should give a 422 error if id is not a quest id', async () => {
    const response = await requestMaker.patch({
      endpoint: `${API_PREFIX}/quests/not-valid-id`,
      body: { title: 'New Title' },
      expectedStatus: 422,
    });

    checkErrors(response, [{ code: 'VAL_01', message: invalidDataMessage }]);
  });
});
