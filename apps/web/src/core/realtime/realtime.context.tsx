import { useOptionalAuth } from '@core/auth/auth.context';
import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { type StreamStatus, useQuestEventStream } from './use-quest-event-stream';

interface RealtimeContextValue {
  status: StreamStatus;
  subscribe: (listener: () => void) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

/** One SSE connection per session (only while logged in), shared by every page that wants live refreshes. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const auth = useOptionalAuth();
  const listeners = useRef(new Set<() => void>());

  const notify = useCallback(() => {
    for (const listener of listeners.current) {
      listener();
    }
  }, []);

  const { status } = useQuestEventStream({ onEvent: notify, enabled: Boolean(auth?.player) });

  const subscribe = useCallback((listener: () => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  const value = useMemo(() => ({ status, subscribe }), [status, subscribe]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

/** Runs `refresh` whenever the server reports a change. No-op outside a RealtimeProvider. */
export function useRealtimeRefresh(refresh: () => void): void {
  const context = useContext(RealtimeContext);
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const subscribe = context?.subscribe;

  useEffect(() => {
    if (!subscribe) {
      return;
    }
    return subscribe(() => refreshRef.current());
  }, [subscribe]);
}

export function useRealtimeStatus(): StreamStatus {
  return useContext(RealtimeContext)?.status ?? 'disconnected';
}
