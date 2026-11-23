import type {
  Achievement,
  PageInfo,
  Paginated,
  PlayerProgress,
  Quest,
  QuestDetail,
  QuestEvent,
  QuestStep,
} from '@domain/model/quest.model';
import { type ZodType, z } from 'zod';

export const questStatusSchema = z.enum(['open', 'in_progress', 'resolved']);
export const questDifficultySchema = z.enum(['easy', 'normal', 'high']);

export const achievementSchema = z.object({
  code: z.string(),
  title: z.string(),
  description: z.string(),
  unlocked: z.boolean(),
  unlockedAt: z.string().nullable().optional(),
}) satisfies ZodType<Achievement>;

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
  stepsCount: z.number().default(0),
  completedStepsCount: z.number().default(0),
  newlyUnlockedAchievements: z.array(achievementSchema).default([]),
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

export const playerProgressSchema = z.object({
  totalXp: z.number(),
  level: z.number(),
  currentLevelXp: z.number(),
  progressPercent: z.number(),
  countsByStatus: z.object({ open: z.number(), inProgress: z.number(), resolved: z.number() }),
  overdueCount: z.number(),
  currentStreakDays: z.number().default(0),
  longestStreakDays: z.number().default(0),
  achievements: z.array(achievementSchema).default([]),
}) satisfies ZodType<PlayerProgress>;

export const questStepSchema = z.object({
  id: z.string(),
  title: z.string(),
  done: z.boolean(),
  position: z.number(),
  createdAt: z.string(),
}) satisfies ZodType<QuestStep>;

export const questDetailSchema = questSchema.extend({
  steps: z.array(questStepSchema).default([]),
}) satisfies ZodType<QuestDetail>;

export const questEventSchema = z.object({
  id: z.string(),
  questId: z.string(),
  type: z.string(),
  payload: z.record(z.string(), z.unknown()).default({}),
  createdAt: z.string(),
}) satisfies ZodType<QuestEvent>;

export const paginatedQuestEventSchema = z.object({
  nodes: z.array(questEventSchema),
  count: z.number(),
  pageInfo: pageInfoSchema,
}) satisfies ZodType<Paginated<QuestEvent>>;
