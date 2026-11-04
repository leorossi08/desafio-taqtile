import type { QuestDifficulty, QuestStatus } from '@domain/model/quest.model';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

export const QUEST_STATUS_COLUMNS: Array<{ status: QuestStatus; title: string; subtitle: string }> = [
  { status: 'open', title: 'Pergaminhos Novos', subtitle: 'À espera de um campeão' },
  { status: 'in_progress', title: 'Em Jornada', subtitle: 'Heróis na estrada' },
  { status: 'resolved', title: 'Lendas Concluídas', subtitle: 'Já nas canções' },
];

export const QUEST_DIFFICULTY_LABEL: Record<QuestDifficulty, string> = {
  easy: 'Fácil',
  normal: 'Normal',
  high: 'Difícil',
};

export const NEXT_STATUS: Partial<Record<QuestStatus, QuestStatus>> = {
  open: 'in_progress',
  in_progress: 'resolved',
};

export const PREVIOUS_STATUS: Partial<Record<QuestStatus, QuestStatus>> = {
  in_progress: 'open',
  resolved: 'in_progress',
};

export const STATUS_COLUMN_TITLE: Record<QuestStatus, string> = {
  open: 'Pergaminhos Novos',
  in_progress: 'Em Jornada',
  resolved: 'Lendas Concluídas',
};

export const ADVANCE_LABEL: Partial<Record<QuestStatus, string>> = {
  open: 'Aceitar missão',
  in_progress: 'Selar a vitória',
};

export function formatQuestAge(createdAt: string): string {
  return `Aberta há ${formatDistanceToNow(new Date(createdAt), { locale: ptBR })}`;
}

export function isQuestOverdue(quest: { dueDate?: string | null; status: QuestStatus }): boolean {
  if (!quest.dueDate || quest.status === 'resolved') {
    return false;
  }
  return new Date(quest.dueDate).getTime() < Date.now();
}

export function formatQuestDueDate(dueDate: string): string {
  const date = new Date(dueDate);
  return `Prazo: ${date.toLocaleDateString('pt-BR', { timeZone: 'UTC' })}`;
}

export function calculatePlayerProgress(quests: Array<{ status: QuestStatus; xpReward: number }>) {
  const totalXp = quests.filter(q => q.status === 'resolved').reduce((sum, q) => sum + q.xpReward, 0);

  const level = Math.floor(totalXp / 100) + 1;
  const currentLevelXp = totalXp % 100;
  const progressPercent = currentLevelXp;

  return {
    totalXp,
    level,
    currentLevelXp,
    progressPercent,
  };
}

export type XpSortOrder = 'default' | 'desc' | 'asc';

export function getLevelTitle(level: number): string {
  if (level >= 5) {
    return 'Lenda';
  }
  if (level === 4) {
    return 'Mestre';
  }
  if (level === 3) {
    return 'Guerreiro';
  }
  if (level === 2) {
    return 'Aventureiro';
  }
  return 'Recruta';
}

export function sortQuestsByXp<T extends { xpReward: number }>(quests: T[], order: XpSortOrder): T[] {
  if (order === 'desc') {
    return [...quests].sort((a, b) => b.xpReward - a.xpReward);
  }
  if (order === 'asc') {
    return [...quests].sort((a, b) => a.xpReward - b.xpReward);
  }
  return quests;
}
