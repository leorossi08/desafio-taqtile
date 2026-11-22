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

export function formatDateInputMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function isoToBrDate(iso?: string | null): string {
  if (!iso) {
    return '';
  }
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    return '';
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function brDateToIsoEndOfDay(brDate: string): string | null {
  const match = brDate.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) {
    return null;
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date = new Date(Date.UTC(year, month - 1, day, 23, 59, 59));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date.toISOString();
}

export function brDateToNativeDateValue(brDate: string): string {
  const iso = brDateToIsoEndOfDay(brDate);
  if (!iso) {
    return '';
  }
  return iso.slice(0, 10);
}

export function nativeDateValueToBrDate(nativeValue: string): string {
  return isoToBrDate(nativeValue);
}
