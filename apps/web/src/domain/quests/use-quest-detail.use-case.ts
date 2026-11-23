import { ApiError } from '@core/http/http-client';
import {
  addQuestStep,
  deleteQuestStep,
  getQuest,
  listQuestEvents,
  updateQuest,
  updateQuestStep,
} from '@data/quests/quests.datasource';
import type { Achievement, QuestDetail, QuestEvent } from '@domain/model/quest.model';
import { useCallback, useEffect, useState } from 'react';

interface UseQuestDetailResult {
  quest: QuestDetail | null;
  events: QuestEvent[];
  isLoading: boolean;
  error: ApiError | null;
  addStep: (title: string) => Promise<boolean>;
  toggleStep: (stepId: string, done: boolean, autoCompleteQuest: boolean) => Promise<boolean>;
  removeStep: (stepId: string) => Promise<boolean>;
  /** Sets (ISO instant) or clears (null) the due date. */
  updateDueDate: (dueDate: string | null) => Promise<boolean>;
}

/**
 * Loads the full quest (with steps) and its timeline while `questId` is set.
 * `onChanged` fires after every successful mutation so the board can refetch.
 */
export function useQuestDetail(
  questId: string | null,
  onChanged?: (newlyUnlocked?: Achievement[]) => void,
  refreshKey = 0,
): UseQuestDetailResult {
  const [quest, setQuest] = useState<QuestDetail | null>(null);
  const [events, setEvents] = useState<QuestEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const reloadEvents = useCallback(async (id: string) => {
    try {
      setEvents(await listQuestEvents(id));
    } catch {
      // The timeline is secondary: keep the previous one if it fails to refresh.
    }
  }, []);

  useEffect(() => {
    if (!questId) {
      setQuest(null);
      setEvents([]);
      return;
    }
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    Promise.all([getQuest(questId, controller.signal), listQuestEvents(questId, controller.signal)])
      .then(([detail, timeline]) => {
        if (!controller.signal.aborted) {
          setQuest(detail);
          setEvents(timeline);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err instanceof ApiError ? err : new ApiError('Falha ao carregar a missão'));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });
    return () => controller.abort();
  }, [questId, refreshKey]);

  const run = useCallback(
    async (action: (id: string) => Promise<QuestDetail | null>, failure: string): Promise<boolean> => {
      if (!questId) {
        return false;
      }
      setError(null);
      try {
        const updated = await action(questId);
        let unlocked: Achievement[] | undefined;
        if (updated) {
          setQuest(updated);
          unlocked = updated.newlyUnlockedAchievements;
        } else {
          setQuest(await getQuest(questId));
        }
        void reloadEvents(questId);
        onChanged?.(unlocked);
        return true;
      } catch (err) {
        setError(err instanceof ApiError ? err : new ApiError(failure));
        return false;
      }
    },
    [questId, onChanged, reloadEvents],
  );

  const addStep = useCallback(
    (title: string) => run(id => addQuestStep(id, title), 'Falha ao adicionar a etapa'),
    [run],
  );

  const toggleStep = useCallback(
    (stepId: string, done: boolean, autoCompleteQuest: boolean) =>
      run(id => updateQuestStep(id, stepId, { done, autoCompleteQuest }), 'Falha ao atualizar a etapa'),
    [run],
  );

  const removeStep = useCallback(
    (stepId: string) =>
      run(async id => {
        await deleteQuestStep(id, stepId);
        return null;
      }, 'Falha ao remover a etapa'),
    [run],
  );

  const updateDueDate = useCallback(
    (dueDate: string | null) =>
      run(async id => {
        await updateQuest(id, { dueDate });
        return null;
      }, 'Falha ao atualizar o prazo'),
    [run],
  );

  return { quest, events, isLoading, error, addStep, toggleStep, removeStep, updateDueDate };
}
