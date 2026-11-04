import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { dbClient } from '@repo/db';
import { clearDatabase, QuestsSeed } from '@repo/db/test';
import { API_PREFIX } from '#api/rest.config.js';
import type { Quest } from '#domain/model/quests.model.js';
import { QuestErrors } from '#domain/quests/quests.error.js';
import { checkErrors } from '#test/checkers/checker.test.js';
import { RequestMaker } from '#test/request-maker.test.js';

describe('DELETE /quests/:id', () => {
  const invalidDataMessage = 'Os dados enviados são inválidos. Por favor, reveja as informações.';
  let requestMaker: RequestMaker<Quest>;

  beforeEach(() => {
    requestMaker = new RequestMaker();
  });

  afterEach(async () => {
    await clearDatabase();
  });

  it('should soft delete the quest successfully and exclude it from listings', async () => {
    const questDb = await QuestsSeed.insert({ title: 'Quest to delete' });

    await requestMaker.delete({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      expectedStatus: 204,
    });

    const inDb = await dbClient.query.questTable.findFirst({
      where: { id: questDb.id },
    });
    expect(inDb).toBeDefined();
    expect(inDb?.deletedAt).not.toBeNull();
    expect(inDb?.deletedAt).toBeInstanceOf(Date);

    // GET /quests/:id should now return 404
    const getResponse = await requestMaker.get({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      expectedStatus: 404,
    });
    checkErrors(getResponse, [QuestErrors.NotFound]);

    // GET /quests should exclude it
    const listResponse = await requestMaker.get({
      endpoint: `${API_PREFIX}/quests`,
      expectedStatus: 200,
    });
    expect((listResponse.data as any).nodes).toHaveLength(0);
  });

  it('should give a 404 error if the quest does not exist', async () => {
    const response = await requestMaker.delete({
      endpoint: `${API_PREFIX}/quests/q_missing`,
      expectedStatus: 404,
    });

    checkErrors(response, [QuestErrors.NotFound]);
  });

  it('should give a 404 error if the quest is already soft-deleted', async () => {
    const questDb = await QuestsSeed.insert({ deletedAt: new Date() });

    const response = await requestMaker.delete({
      endpoint: `${API_PREFIX}/quests/${questDb.id}`,
      expectedStatus: 404,
    });

    checkErrors(response, [QuestErrors.NotFound]);
  });

  it('should give a 422 error if the id is not a quest id', async () => {
    const response = await requestMaker.delete({
      endpoint: `${API_PREFIX}/quests/invalid-id`,
      expectedStatus: 422,
    });

    checkErrors(response, [{ code: 'VAL_01', message: invalidDataMessage }]);
  });
});
