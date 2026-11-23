import { API_BASE_URL } from '@core/http/http-client';
import { recordTelemetryEvent } from '@core/telemetry/logger';
import { useEffect, useRef, useState } from 'react';

export type StreamStatus = 'connected' | 'reconnecting' | 'disconnected';

/** Server events that mean "something changed, refetch". `connected` is only the handshake. */
export const QUEST_STREAM_EVENTS = [
  'quest.created',
  'quest.updated',
  'quest.deleted',
  'quest.restored',
  'step.changed',
  'player.updated',
  'pomodoro.completed',
] as const;

interface UseQuestEventStreamOptions {
  /** Called once per burst of server events (debounced). */
  onEvent: () => void;
  enabled?: boolean;
  debounceMs?: number;
}

/**
 * Subscribes to GET /quests/events (Server-Sent Events) so changes made in other tabs/devices show up live.
 * EventSource reconnects by itself; we only mirror its state and debounce the refetch trigger.
 */
export function useQuestEventStream({ onEvent, enabled = true, debounceMs = 150 }: UseQuestEventStreamOptions): {
  status: StreamStatus;
} {
  const [status, setStatus] = useState<StreamStatus>('disconnected');
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!enabled || typeof EventSource === 'undefined') {
      setStatus('disconnected');
      return;
    }

    setStatus('reconnecting');
    const source = new EventSource(`${API_BASE_URL}/quests/events`, { withCredentials: true });
    let timer: ReturnType<typeof setTimeout> | null = null;

    const schedule = () => {
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        timer = null;
        onEventRef.current();
      }, debounceMs);
    };

    source.onopen = () => {
      setStatus('connected');
      recordTelemetryEvent({ event: 'sse.status', status: 'connected' });
    };
    source.onerror = () => {
      const next = source.readyState === EventSource.CLOSED ? 'disconnected' : 'reconnecting';
      setStatus(next);
      recordTelemetryEvent({ event: 'sse.status', status: next });
    };
    source.addEventListener('connected', () => setStatus('connected'));
    for (const type of QUEST_STREAM_EVENTS) {
      source.addEventListener(type, schedule);
    }

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      source.close();
    };
  }, [enabled, debounceMs]);

  return { status };
}
