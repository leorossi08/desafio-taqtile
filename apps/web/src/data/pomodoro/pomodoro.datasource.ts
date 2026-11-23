import { apiRequest } from '@core/http/http-client';
import type { CreatePomodoroSessionInput, PomodoroSession, PomodoroStats } from '@domain/model/pomodoro.model';
import { z } from 'zod';
import { achievementSchema } from '../quests/quest.schema';

const sessionSchema = z.object({
  id: z.string(),
  mode: z.enum(['work', 'short_break', 'long_break']),
  durationSeconds: z.number(),
  questId: z.string().nullable().optional(),
  completedAt: z.string(),
  newlyUnlockedAchievements: z.array(achievementSchema).default([]),
}) satisfies z.ZodType<PomodoroSession>;

const statsSchema = z.object({
  completedWorkSessions: z.number(),
  totalFocusMinutes: z.number(),
  todayWorkSessions: z.number(),
  todayFocusMinutes: z.number(),
}) satisfies z.ZodType<PomodoroStats>;

export async function createPomodoroSession(input: CreatePomodoroSessionInput): Promise<PomodoroSession> {
  const response = await apiRequest<unknown>('/pomodoro/sessions', {
    method: 'POST',
    body: JSON.stringify({
      mode: input.mode,
      durationSeconds: input.durationSeconds,
      ...(input.questId ? { questId: input.questId } : {}),
    }),
  });
  return sessionSchema.parse(response);
}

export async function getPomodoroStats(signal?: AbortSignal): Promise<PomodoroStats> {
  const response = await apiRequest<unknown>('/pomodoro/stats', { signal });
  return statsSchema.parse(response);
}
