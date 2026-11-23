import { ApiError } from '@core/http/http-client';
import { restoreQuest } from '@data/quests/quests.datasource';
import { useState } from 'react';

interface UseRestoreQuestResult {
  restoreQuest: (id: string) => Promise<boolean>;
  isLoading: boolean;
  error: ApiError | null;
}

export function useRestoreQuest(): UseRestoreQuestResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const submit = async (id: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      await restoreQuest(id);
      return true;
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError('Falha ao restaurar a missão'));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { restoreQuest: submit, isLoading, error };
}
