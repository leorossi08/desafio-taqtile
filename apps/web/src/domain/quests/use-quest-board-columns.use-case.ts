import { ApiError } from '@core/http/http-client';
import { listQuests } from '@data/quests/quests.datasource';
import type { DueFilter, Quest, QuestDifficulty, QuestSortBy, QuestStatus } from '@domain/model/quest.model';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export const COLUMN_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const STATUSES: QuestStatus[] = ['open', 'in_progress', 'resolved'];

export interface BoardFilters {
  search?: string;
  difficulties?: QuestDifficulty[];
  tag?: string;
  dueFilter?: DueFilter;
  sortBy?: QuestSortBy;
}

export interface BoardColumnState {
  quests: Quest[];
  count: number;
  hasNextPage: boolean;
  isLoadingMore: boolean;
}

export type BoardColumns = Record<QuestStatus, BoardColumnState>;

export interface UseQuestBoardColumnsResult {
  columns: BoardColumns;
  isLoading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
  loadMore: (status: QuestStatus) => Promise<void>;
}

const emptyColumn = (): BoardColumnState => ({ quests: [], count: 0, hasNextPage: false, isLoadingMore: false });
const emptyColumns = (): BoardColumns => ({
  open: emptyColumn(),
  in_progress: emptyColumn(),
  resolved: emptyColumn(),
});

export function useQuestBoardColumns(filters: BoardFilters = {}): UseQuestBoardColumnsResult {
  const [columns, setColumns] = useState<BoardColumns>(emptyColumns);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const columnsRef = useRef(columns);
  columnsRef.current = columns;

  const difficultiesKey = (filters.difficulties ?? []).join(',');
  const { search, tag, dueFilter, sortBy } = filters;
  const query = useMemo(
    () => ({
      search,
      tag,
      dueFilter,
      sortBy,
      difficulties: difficultiesKey ? (difficultiesKey.split(',') as QuestDifficulty[]) : undefined,
    }),
    [search, tag, dueFilter, sortBy, difficultiesKey],
  );

  const load = useCallback(
    async (keepLoadedSize: boolean) => {
      // Only the latest request may update the state: a slower, older response must not overwrite it.
      requestRef.current?.abort();
      const request = new AbortController();
      requestRef.current = request;

      setIsLoading(true);
      setError(null);

      try {
        const results = await Promise.all(
          STATUSES.map(status => {
            const loaded = keepLoadedSize ? columnsRef.current[status].quests.length : 0;
            const limit = Math.min(MAX_PAGE_SIZE, Math.max(COLUMN_PAGE_SIZE, loaded));
            return listQuests({ ...query, status, limit, offset: 0 }, request.signal);
          }),
        );
        if (!request.signal.aborted) {
          const next = emptyColumns();
          STATUSES.forEach((status, index) => {
            const page = results[index];
            next[status] = {
              quests: page.nodes,
              count: page.count,
              hasNextPage: page.pageInfo.hasNextPage,
              isLoadingMore: false,
            };
          });
          setColumns(next);
        }
      } catch (err) {
        if (!request.signal.aborted) {
          setError(err instanceof ApiError ? err : new ApiError('Falha ao carregar as missões'));
        }
      } finally {
        if (!request.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [query],
  );

  useEffect(() => {
    void load(false);
    return () => requestRef.current?.abort();
  }, [load]);

  const refetch = useCallback(() => load(true), [load]);

  const loadMore = useCallback(
    async (status: QuestStatus) => {
      const current = columnsRef.current[status];
      if (!current.hasNextPage || current.isLoadingMore) {
        return;
      }
      const request = requestRef.current;
      setColumns(prev => ({ ...prev, [status]: { ...prev[status], isLoadingMore: true } }));
      try {
        const page = await listQuests(
          { ...query, status, limit: COLUMN_PAGE_SIZE, offset: current.quests.length },
          request?.signal,
        );
        if (request?.signal.aborted) {
          return;
        }
        setColumns(prev => {
          const known = new Set(prev[status].quests.map(quest => quest.id));
          return {
            ...prev,
            [status]: {
              quests: [...prev[status].quests, ...page.nodes.filter(quest => !known.has(quest.id))],
              count: page.count,
              hasNextPage: page.pageInfo.hasNextPage,
              isLoadingMore: false,
            },
          };
        });
      } catch (err) {
        if (request?.signal.aborted) {
          return;
        }
        setColumns(prev => ({ ...prev, [status]: { ...prev[status], isLoadingMore: false } }));
        setError(err instanceof ApiError ? err : new ApiError('Falha ao carregar mais missões'));
      }
    },
    [query],
  );

  return { columns, isLoading, error, refetch, loadMore };
}
