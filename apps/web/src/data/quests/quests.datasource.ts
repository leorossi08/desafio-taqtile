import { apiRequest } from '@core/http/http-client';
import type {
  DueFilter,
  Paginated,
  PlayerProgress,
  Quest,
  QuestDetail,
  QuestDifficulty,
  QuestEvent,
  QuestInput,
  QuestSortBy,
  QuestStatus,
  UpdateQuestInput,
} from '@domain/model/quest.model';
import {
  paginatedQuestEventSchema,
  paginatedQuestSchema,
  playerProgressSchema,
  questDetailSchema,
  questSchema,
} from './quest.schema';

interface ListQuestsParams {
  status?: QuestStatus;
  search?: string;
  tag?: string;
  difficulties?: QuestDifficulty[];
  dueFilter?: DueFilter;
  dueFrom?: string;
  dueTo?: string;
  sortBy?: QuestSortBy;
  limit?: number;
  offset?: number;
}

export async function listQuests(params: ListQuestsParams = {}, signal?: AbortSignal): Promise<Paginated<Quest>> {
  const query = new URLSearchParams();
  if (params.status) {
    query.set('status', params.status);
  }
  if (params.search && params.search.trim()) {
    query.set('search', params.search.trim());
  }
  if (params.tag && params.tag.trim()) {
    query.set('tag', params.tag.trim());
  }
  if (params.difficulties && params.difficulties.length > 0) {
    query.set('difficulties', params.difficulties.join(','));
  }
  if (params.dueFilter && params.dueFilter !== 'all') {
    query.set('dueFilter', params.dueFilter);
  }
  if (params.dueFrom) {
    query.set('dueFrom', params.dueFrom);
  }
  if (params.dueTo) {
    query.set('dueTo', params.dueTo);
  }
  if (params.sortBy && params.sortBy !== 'created_desc') {
    query.set('sortBy', params.sortBy);
  }
  if (params.limit != null) {
    query.set('limit', String(params.limit));
  }
  if (params.offset != null) {
    query.set('offset', String(params.offset));
  }

  const queryString = query.toString();
  const response = await apiRequest<unknown>(`/quests${queryString ? `?${queryString}` : ''}`, { signal });
  return paginatedQuestSchema.parse(response);
}

export async function createQuest(input: QuestInput): Promise<Quest> {
  const response = await apiRequest<unknown>('/quests', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return questSchema.parse(response);
}

export async function updateQuest(id: string, input: UpdateQuestInput): Promise<Quest> {
  const response = await apiRequest<unknown>(`/quests/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return questSchema.parse(response);
}

export async function deleteQuest(id: string): Promise<void> {
  await apiRequest<void>(`/quests/${id}`, {
    method: 'DELETE',
  });
}

export async function listTrashedQuests(
  params: { limit?: number; offset?: number } = {},
  signal?: AbortSignal,
): Promise<Paginated<Quest>> {
  const query = new URLSearchParams();
  if (params.limit != null) {
    query.set('limit', String(params.limit));
  }
  if (params.offset != null) {
    query.set('offset', String(params.offset));
  }
  const queryString = query.toString();
  const response = await apiRequest<unknown>(`/quests/trash${queryString ? `?${queryString}` : ''}`, { signal });
  return paginatedQuestSchema.parse(response);
}

export async function restoreQuest(id: string): Promise<Quest> {
  const response = await apiRequest<unknown>(`/quests/${id}/restore`, { method: 'POST' });
  return questSchema.parse(response);
}

export async function permanentlyDeleteQuest(id: string): Promise<void> {
  await apiRequest<void>(`/quests/${id}/permanent`, { method: 'DELETE' });
}

export async function getPlayerProgress(signal?: AbortSignal): Promise<PlayerProgress> {
  const response = await apiRequest<unknown>('/player/progress', { signal });
  return playerProgressSchema.parse(response);
}

export async function getQuest(id: string, signal?: AbortSignal): Promise<QuestDetail> {
  const response = await apiRequest<unknown>(`/quests/${id}`, { signal });
  return questDetailSchema.parse(response);
}

export async function addQuestStep(questId: string, title: string): Promise<QuestDetail> {
  const response = await apiRequest<unknown>(`/quests/${questId}/steps`, {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
  return questDetailSchema.parse(response);
}

export async function updateQuestStep(
  questId: string,
  stepId: string,
  input: { title?: string; done?: boolean; autoCompleteQuest?: boolean },
): Promise<QuestDetail> {
  const response = await apiRequest<unknown>(`/quests/${questId}/steps/${stepId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return questDetailSchema.parse(response);
}

export async function deleteQuestStep(questId: string, stepId: string): Promise<void> {
  await apiRequest<void>(`/quests/${questId}/steps/${stepId}`, { method: 'DELETE' });
}

export async function listQuestEvents(questId: string, signal?: AbortSignal): Promise<QuestEvent[]> {
  const response = await apiRequest<unknown>(`/quests/${questId}/events?limit=200`, { signal });
  return paginatedQuestEventSchema.parse(response).nodes;
}
