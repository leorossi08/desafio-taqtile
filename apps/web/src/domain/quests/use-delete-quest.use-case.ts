import { ApiError } from '@core/http/http-client';
import { deleteQuest } from '@data/quests/quests.datasource';
import { useState } from 'react';

interface UseDeleteQuestResult {
  deleteQuest: (id: string) => Promise<boolean>;
  isLoading: boolean;
  error: ApiError | null;
}

export function useDeleteQuest(): UseDeleteQuestResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const submit = async (id: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      await deleteQuest(id);
      return true;
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError('Falha ao excluir a missão'));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { deleteQuest: submit, isLoading, error };
}
