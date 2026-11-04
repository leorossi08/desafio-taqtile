import type { Paginated, PageInfo, Quest } from '@domain/model/quest.model';
import { type ZodType, z } from 'zod';

export const questStatusSchema = z.enum(['open', 'in_progress', 'resolved']);
export const questDifficultySchema = z.enum(['easy', 'normal', 'high']);

export const questSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  status: questStatusSchema,
  difficulty: questDifficultySchema,
  xpReward: z.number(),
  tags: z.array(z.string()).default([]),
  dueDate: z.string().nullable().optional(),
  createdAt: z.string(),
}) satisfies ZodType<Quest>;

const pageInfoSchema = z.object({
  limit: z.number(),
  offset: z.number(),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
}) satisfies ZodType<PageInfo>;

export const paginatedQuestSchema = z.object({
  nodes: z.array(questSchema),
  count: z.number(),
  pageInfo: pageInfoSchema,
}) satisfies ZodType<Paginated<Quest>>;
