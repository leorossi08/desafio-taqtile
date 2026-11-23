import { ApiError } from '@core/http/http-client';
import { getPlayerProgress } from '@data/quests/quests.datasource';
import type { PlayerProgress } from '@domain/model/quest.model';
import { useCallback, useEffect, useRef, useState } from 'react';

interface UsePlayerProgressResult {
  progress: PlayerProgress | null;
  error: ApiError | null;
  refetch: () => Promise<void>;
}

export function usePlayerProgress(): UsePlayerProgressResult {
  const [progress, setProgress] = useState<PlayerProgress | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    try {
      const result = await getPlayerProgress(request.signal);
      if (!request.signal.aborted) {
        setProgress(result);
        setError(null);
      }
    } catch (err) {
      if (!request.signal.aborted) {
        setError(err instanceof ApiError ? err : new ApiError('Falha ao carregar o progresso'));
      }
    }
  }, []);

  useEffect(() => {
    void load();
    return () => requestRef.current?.abort();
  }, [load]);

  return { progress, error, refetch: load };
}
