export type QuestStatus = 'open' | 'in_progress' | 'resolved';
export type QuestDifficulty = 'easy' | 'normal' | 'high';

export interface Achievement {
  code: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string | null;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  status: QuestStatus;
  difficulty: QuestDifficulty;
  xpReward: number;
  tags?: string[];
  dueDate?: string | null;
  createdAt: string;
  stepsCount?: number;
  completedStepsCount?: number;
  /** Only filled by mutations that resolve a quest. */
  newlyUnlockedAchievements?: Achievement[];
}

export interface QuestStep {
  id: string;
  title: string;
  done: boolean;
  position: number;
  createdAt: string;
}

export interface QuestDetail extends Quest {
  steps: QuestStep[];
}

export interface QuestEvent {
  id: string;
  questId: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface QuestInput {
  title: string;
  description: string;
  difficulty?: QuestDifficulty;
  tags?: string[];
  dueDate?: string | null;
}

export interface UpdateQuestInput {
  title?: string;
  description?: string;
  status?: QuestStatus;
  difficulty?: QuestDifficulty;
  tags?: string[];
  dueDate?: string | null;
}

export interface PageInfo {
  limit: number;
  offset: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface Paginated<T> {
  nodes: T[];
  count: number;
  pageInfo: PageInfo;
}

export type DueFilter = 'all' | 'overdue' | 'due_week' | 'no_due_date';
export type QuestSortBy = 'created_desc' | 'xp_desc' | 'xp_asc' | 'due_asc' | 'due_desc';

export interface PlayerProgress {
  totalXp: number;
  level: number;
  currentLevelXp: number;
  progressPercent: number;
  countsByStatus: Record<'open' | 'inProgress' | 'resolved', number>;
  overdueCount: number;
  currentStreakDays: number;
  longestStreakDays: number;
  achievements: Achievement[];
}
