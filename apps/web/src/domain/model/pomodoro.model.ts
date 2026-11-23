import type { Achievement } from './quest.model';

export type PomodoroMode = 'work' | 'short_break' | 'long_break';

export interface PomodoroSession {
  id: string;
  mode: PomodoroMode;
  durationSeconds: number;
  questId?: string | null;
  completedAt: string;
  newlyUnlockedAchievements?: Achievement[];
}

export interface PomodoroStats {
  completedWorkSessions: number;
  totalFocusMinutes: number;
  todayWorkSessions: number;
  todayFocusMinutes: number;
}

export interface CreatePomodoroSessionInput {
  mode: PomodoroMode;
  durationSeconds: number;
  questId?: string | null;
}
