import { ApiError } from '@core/http/http-client';
import { listQuests, updateQuest } from '@data/quests/quests.datasource';
import type { Quest } from '@domain/model/quest.model';
import { useCallback, useEffect, useRef, useState } from 'react';

const PAGE_SIZE = 100;
const MAX_PAGES = 5;

export interface CalendarRange {
  /** ISO instants delimiting the visible grid. */
  from: string;
  to: string;
}

interface UseCalendarQuestsResult {
  /** Quests whose due date falls inside the visible range. */
  scheduled: Quest[];
  /** Open / in-progress quests without a due date. */
  unscheduled: Quest[];
  isLoading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
  /** Optimistically sets (or clears, with null) the due date. Resolves false after rolling back on failure. */
  moveDueDate: (questId: string, dueDate: string | null) => Promise<boolean>;
}

async function fetchAll(params: Parameters<typeof listQuests>[0], signal: AbortSignal): Promise<Quest[]> {
  const result: Quest[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await listQuests({ ...params, limit: PAGE_SIZE, offset: page * PAGE_SIZE }, signal);
    result.push(...response.nodes);
    if (!response.pageInfo.hasNextPage) {
      break;
    }
  }
  return result;
}

export function useCalendarQuests(range: CalendarRange): UseCalendarQuestsResult {
  const [scheduled, setScheduled] = useState<Quest[]>([]);
  const [unscheduled, setUnscheduled] = useState<Quest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const stateRef = useRef({ scheduled, unscheduled });
  stateRef.current = { scheduled, unscheduled };

  const load = useCallback(async () => {
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    setIsLoading(true);
    setError(null);
    try {
      const [dated, open, inProgress] = await Promise.all([
        fetchAll({ dueFrom: range.from, dueTo: range.to }, request.signal),
        fetchAll({ dueFilter: 'no_due_date', status: 'open' }, request.signal),
        fetchAll({ dueFilter: 'no_due_date', status: 'in_progress' }, request.signal),
      ]);
      if (!request.signal.aborted) {
        setScheduled(dated);
        setUnscheduled([...inProgress, ...open]);
      }
    } catch (err) {
      if (!request.signal.aborted) {
        setError(err instanceof ApiError ? err : new ApiError('Falha ao carregar o calendário'));
      }
    } finally {
      if (!request.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [range.from, range.to]);

  useEffect(() => {
    void load();
    return () => requestRef.current?.abort();
  }, [load]);

  const moveDueDate = useCallback(async (questId: string, dueDate: string | null): Promise<boolean> => {
    const previous = stateRef.current;
    const quest = [...previous.scheduled, ...previous.unscheduled].find(item => item.id === questId);
    if (!quest) {
      return false;
    }
    const moved: Quest = { ...quest, dueDate };
    setScheduled(list => {
      const without = list.filter(item => item.id !== questId);
      return dueDate ? [...without, moved] : without;
    });
    setUnscheduled(list => {
      const without = list.filter(item => item.id !== questId);
      return !dueDate && quest.status !== 'resolved' ? [moved, ...without] : without;
    });

    try {
      await updateQuest(questId, { dueDate });
      return true;
    } catch {
      setScheduled(previous.scheduled);
      setUnscheduled(previous.unscheduled);
      return false;
    }
  }, []);

  return { scheduled, unscheduled, isLoading, error, refetch: load, moveDueDate };
}
