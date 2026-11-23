import { listQuests } from '@data/quests/quests.datasource';
import type { Quest } from '@domain/model/quest.model';
import { useEffect, useState } from 'react';

/** Open and in-progress quests a focus cycle can be linked to. Loaded lazily, while `enabled`. */
export function usePomodoroQuestOptions(enabled: boolean): Quest[] {
  const [quests, setQuests] = useState<Quest[]>([]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const controller = new AbortController();
    Promise.all([
      listQuests({ status: 'in_progress', limit: 100 }, controller.signal),
      listQuests({ status: 'open', limit: 100 }, controller.signal),
    ])
      .then(([inProgress, open]) => {
        if (!controller.signal.aborted) {
          setQuests([...inProgress.nodes, ...open.nodes]);
        }
      })
      .catch(() => {
        // The selector is optional; the timer works without it.
      });
    return () => controller.abort();
  }, [enabled]);

  return quests;
}
