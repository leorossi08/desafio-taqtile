import type { PageInput, Paginated } from '@repo/core/pagination';
import { buildPageInfo } from '@repo/core/pagination';
import { DatabaseIdGenerator, dbClient, type QuestEntity, questTable, questTagTable, tagTable } from '@repo/db';
import { and, count, desc, eq, ilike, inArray, isNull } from 'drizzle-orm';
import { z } from 'zod';
import {
  QUEST_DIFFICULTIES,
  QUEST_STATUSES,
  type QuestData,
  type QuestInput,
  type QuestStatus,
  type UpdateQuestInput,
} from '#domain/model/quests.model.js';

const EXTERNAL_ID_PREFIX = 'q_';

// The columns are plain varchar, so values are checked here instead of trusting a cast.
const StatusColumn = z.enum(QUEST_STATUSES);
const DifficultyColumn = z.enum(QUEST_DIFFICULTIES);

export const QuestsDbDatasource = {
  async create(input: QuestInput): Promise<QuestData> {
    const id = DatabaseIdGenerator.generate(EXTERNAL_ID_PREFIX);
    const createdAt = new Date(Date.now() + 3 * 60 * 60 * 1000);

    const [quest] = await dbClient
      .insert(questTable)
      .values({
        id,
        title: input.title,
        description: input.description,
        status: 'open',
        difficulty: input.difficulty ?? 'normal',
        dueDate: input.dueDate,
        createdAt,
      })
      .returning();

    const tags = input.tags ? await syncQuestTags(id, input.tags) : [];

    return toQuestData(quest!, tags);
  },

  async update(id: string, input: UpdateQuestInput): Promise<QuestData | null> {
    const values: Partial<QuestEntity> = {};
    if (input.title !== undefined) {
      values.title = input.title;
    }
    if (input.description !== undefined) {
      values.description = input.description;
    }
    if (input.status !== undefined) {
      values.status = input.status;
    }
    if (input.difficulty !== undefined) {
      values.difficulty = input.difficulty;
    }
    if (input.dueDate !== undefined) {
      values.dueDate = input.dueDate;
    }

    if (input.tags !== undefined) {
      await syncQuestTags(id, input.tags);
    }

    if (Object.keys(values).length > 0) {
      const [quest] = await dbClient
        .update(questTable)
        .set(values)
        .where(and(eq(questTable.id, id), isNull(questTable.deletedAt)))
        .returning();

      if (!quest) {
        return null;
      }
      const tags = await fetchTagsForQuest(id);
      return toQuestData(quest, tags);
    }

    return this.findOneById(id);
  },

  async delete(id: string): Promise<boolean> {
    const [quest] = await dbClient
      .update(questTable)
      .set({ deletedAt: new Date() })
      .where(and(eq(questTable.id, id), isNull(questTable.deletedAt)))
      .returning();

    return Boolean(quest);
  },

  async findOneById(id: string): Promise<QuestData | null> {
    const quest = await dbClient.query.questTable.findFirst({ where: { id, deletedAt: { isNull: true } } });
    if (!quest) {
      return null;
    }
    const tags = await fetchTagsForQuest(id);
    return toQuestData(quest, tags);
  },

  async findMany(filters: FindQuestsFilters | undefined, page: PageInput): Promise<Paginated<QuestData>> {
    const offset = page.offset ?? 0;
    const where = buildQuestsWhere(filters);

    const [nodes, totalItems] = await Promise.all([
      dbClient
        .select()
        .from(questTable)
        .where(where)
        .orderBy(desc(questTable.createdAt))
        .limit(page.limit)
        .offset(offset),
      countActiveQuests(filters),
    ]);

    const questIds = nodes.map(n => n.id);
    const tagRows =
      questIds.length > 0
        ? await dbClient
            .select({
              questId: questTagTable.questId,
              tagName: tagTable.name,
            })
            .from(questTagTable)
            .innerJoin(tagTable, eq(questTagTable.tagId, tagTable.id))
            .where(inArray(questTagTable.questId, questIds))
        : [];

    const tagsByQuestId = new Map<string, string[]>();
    for (const row of tagRows) {
      const list = tagsByQuestId.get(row.questId) ?? [];
      list.push(row.tagName);
      tagsByQuestId.set(row.questId, list);
    }

    return {
      nodes: nodes.map(node => toQuestData(node, tagsByQuestId.get(node.id) ?? [])),
      count: totalItems,
      pageInfo: buildPageInfo(page, totalItems),
    };
  },
};

export interface FindQuestsFilters {
  status?: QuestStatus;
  search?: string;
  tag?: string;
}

function escapeLike(text: string): string {
  return text.replace(/[%_\\]/g, '\\$&');
}

function buildQuestsWhere(filters?: FindQuestsFilters) {
  const conditions = [isNull(questTable.deletedAt)];

  if (filters?.status) {
    conditions.push(eq(questTable.status, filters.status));
  }

  if (filters?.search && filters.search.trim().length > 0) {
    const escaped = escapeLike(filters.search.trim());
    conditions.push(ilike(questTable.title, `%${escaped}%`));
  }

  if (filters?.tag && filters.tag.trim().length > 0) {
    const escapedTag = escapeLike(filters.tag.trim());
    const matchingQuests = dbClient
      .select({ questId: questTagTable.questId })
      .from(questTagTable)
      .innerJoin(tagTable, eq(questTagTable.tagId, tagTable.id))
      .where(ilike(tagTable.name, `%${escapedTag}%`));

    conditions.push(inArray(questTable.id, matchingQuests));
  }

  return and(...conditions);
}

function toQuestData(entity: QuestEntity, tags: string[] = []): QuestData {
  return {
    id: entity.id,
    title: entity.title,
    description: entity.description,
    status: StatusColumn.parse(entity.status),
    difficulty: DifficultyColumn.parse(entity.difficulty),
    tags,
    dueDate: entity.dueDate,
    createdAt: entity.createdAt,
  };
}

async function fetchTagsForQuest(questId: string): Promise<string[]> {
  const rows = await dbClient
    .select({ name: tagTable.name })
    .from(questTagTable)
    .innerJoin(tagTable, eq(questTagTable.tagId, tagTable.id))
    .where(eq(questTagTable.questId, questId));

  return rows.map(r => r.name);
}

async function syncQuestTags(questId: string, rawTags: string[]): Promise<string[]> {
  const normalized = Array.from(new Set(rawTags.map(t => t.trim().toLowerCase()).filter(t => t.length > 0)));

  await dbClient.delete(questTagTable).where(eq(questTagTable.questId, questId));

  if (normalized.length === 0) {
    return [];
  }

  for (const name of normalized) {
    await dbClient.insert(tagTable).values({ name }).onConflictDoNothing();
  }

  const existingTags = await dbClient
    .select({ id: tagTable.id, name: tagTable.name })
    .from(tagTable)
    .where(inArray(tagTable.name, normalized));

  if (existingTags.length > 0) {
    await dbClient.insert(questTagTable).values(
      existingTags.map(tag => ({
        questId,
        tagId: tag.id,
      })),
    );
  }

  return existingTags.map(t => t.name);
}

async function countActiveQuests(filters?: FindQuestsFilters): Promise<number> {
  const where = buildQuestsWhere(filters);

  const [row] = await dbClient.select({ value: count() }).from(questTable).where(where);
  return row!.value;
}
