import { ApiError } from '@core/http/http-client';
import { listTrashedQuests, permanentlyDeleteQuest, restoreQuest } from '@data/quests/quests.datasource';
import type { Quest } from '@domain/model/quest.model';
import { useCallback, useEffect, useState } from 'react';

const TRASH_PAGE_SIZE = 20;

interface UseQuestTrashResult {
  quests: Quest[];
  count: number;
  hasNextPage: boolean;
  isLoading: boolean;
  error: ApiError | null;
  loadMore: () => Promise<void>;
  restore: (id: string) => Promise<boolean>;
  removePermanently: (id: string) => Promise<boolean>;
}

/** Loads the trash only while `enabled` (i.e. while the drawer is open). */
export function useQuestTrash(enabled: boolean): UseQuestTrashResult {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [count, setCount] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    listTrashedQuests({ limit: TRASH_PAGE_SIZE, offset: 0 }, controller.signal)
      .then(page => {
        if (!controller.signal.aborted) {
          setQuests(page.nodes);
          setCount(page.count);
          setHasNextPage(page.pageInfo.hasNextPage);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err instanceof ApiError ? err : new ApiError('Falha ao carregar o cemitério'));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });
    return () => controller.abort();
  }, [enabled]);

  const loadMore = useCallback(async () => {
    try {
      const page = await listTrashedQuests({ limit: TRASH_PAGE_SIZE, offset: quests.length });
      setQuests(prev => {
        const known = new Set(prev.map(quest => quest.id));
        return [...prev, ...page.nodes.filter(quest => !known.has(quest.id))];
      });
      setCount(page.count);
      setHasNextPage(page.pageInfo.hasNextPage);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError('Falha ao carregar mais missões'));
    }
  }, [quests.length]);

  const drop = useCallback((id: string) => {
    setQuests(prev => prev.filter(quest => quest.id !== id));
    setCount(prev => Math.max(0, prev - 1));
  }, []);

  const restore = useCallback(
    async (id: string) => {
      try {
        await restoreQuest(id);
        drop(id);
        return true;
      } catch (err) {
        setError(err instanceof ApiError ? err : new ApiError('Falha ao restaurar a missão'));
        return false;
      }
    },
    [drop],
  );

  const removePermanently = useCallback(
    async (id: string) => {
      try {
        await permanentlyDeleteQuest(id);
        drop(id);
        return true;
      } catch (err) {
        setError(err instanceof ApiError ? err : new ApiError('Falha ao excluir a missão'));
        return false;
      }
    },
    [drop],
  );

  return { quests, count, hasNextPage, isLoading, error, loadMore, restore, removePermanently };
}
