import type { DueFilter, QuestDifficulty, QuestSortBy, QuestStatus } from '@domain/model/quest.model';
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

export const XP_PER_LEVEL = 100;

export function questXpDelta(serverStatus: QuestStatus, effectiveStatus: QuestStatus, xpReward: number): number {
  if (serverStatus === effectiveStatus) {
    return 0;
  }
  if (effectiveStatus === 'resolved') {
    return xpReward;
  }
  return serverStatus === 'resolved' ? -xpReward : 0;
}

export function progressFromTotalXp(totalXp: number) {
  const safeXp = Math.max(0, totalXp);
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  return {
    totalXp: safeXp,
    level: Math.floor(safeXp / XP_PER_LEVEL) + 1,
    currentLevelXp,
    progressPercent: Math.floor((currentLevelXp * 100) / XP_PER_LEVEL),
  };
}

export const DUE_FILTER_OPTIONS: Array<{ value: DueFilter; label: string }> = [
  { value: 'all', label: 'Todos os prazos' },
  { value: 'overdue', label: 'Atrasadas' },
  { value: 'due_week', label: 'Vence em 7 dias' },
  { value: 'no_due_date', label: 'Sem prazo' },
];

export const SORT_OPTIONS: Array<{ value: QuestSortBy; label: string }> = [
  { value: 'created_desc', label: 'Mais recentes' },
  { value: 'xp_desc', label: 'Maior XP primeiro' },
  { value: 'xp_asc', label: 'Menor XP primeiro' },
  { value: 'due_asc', label: 'Prazo mais próximo' },
  { value: 'due_desc', label: 'Prazo mais distante' },
];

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

const STATUS_LABEL: Record<string, string> = {
  open: 'Pergaminhos Novos',
  in_progress: 'Em Jornada',
  resolved: 'Lendas Concluídas',
};

const UPDATED_FIELD_LABEL: Record<string, string> = {
  title: 'título',
  description: 'descrição',
  difficulty: 'dificuldade',
  dueDate: 'prazo',
  tags: 'tags',
};

/** Human readable (pt-BR) description of a quest timeline event. */
export function describeQuestEvent(event: { type: string; payload: Record<string, unknown> }): string {
  const stepTitle = typeof event.payload.title === 'string' ? `"${event.payload.title}"` : '';
  switch (event.type) {
    case 'created':
      return 'Missão afixada no quadro.';
    case 'updated': {
      const fields = Array.isArray(event.payload.fields) ? (event.payload.fields as string[]) : [];
      const labels = fields.map(field => UPDATED_FIELD_LABEL[field] ?? field);
      return labels.length > 0 ? `Missão editada (${labels.join(', ')}).` : 'Missão editada.';
    }
    case 'status_changed': {
      const from = STATUS_LABEL[String(event.payload.from)] ?? String(event.payload.from);
      const to = STATUS_LABEL[String(event.payload.to)] ?? String(event.payload.to);
      const auto = event.payload.auto ? ' (todas as etapas concluídas)' : '';
      return `Movida de ${from} para ${to}${auto}.`;
    }
    case 'deleted':
      return 'Enviada ao cemitério.';
    case 'restored':
      return 'Ressuscitada do cemitério.';
    case 'step_added':
      return `Etapa ${stepTitle} adicionada.`;
    case 'step_completed':
      return `Etapa ${stepTitle} concluída.`;
    case 'step_reopened':
      return `Etapa ${stepTitle} reaberta.`;
    case 'step_removed':
      return `Etapa ${stepTitle} removida.`;
    case 'pomodoro_completed':
      return 'Ciclo de foco concluído.';
    default:
      return event.type;
  }
}
