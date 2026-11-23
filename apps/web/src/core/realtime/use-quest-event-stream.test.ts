import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuestEventStream } from './use-quest-event-stream';

class MockEventSource {
  static CLOSED = 2;
  static instances: MockEventSource[] = [];
  url: string;
  withCredentials: boolean;
  readyState = 0;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  listeners = new Map<string, Array<() => void>>();
  close = vi.fn(() => {
    this.readyState = MockEventSource.CLOSED;
  });

  constructor(url: string, init?: { withCredentials?: boolean }) {
    this.url = url;
    this.withCredentials = Boolean(init?.withCredentials);
    MockEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: () => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  emit(type: string) {
    for (const listener of this.listeners.get(type) ?? []) {
      listener();
    }
  }
}

beforeEach(() => {
  MockEventSource.instances = [];
  vi.stubGlobal('EventSource', MockEventSource);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useQuestEventStream', () => {
  it('opens the stream with credentials and reports the connection state', () => {
    const { result } = renderHook(() => useQuestEventStream({ onEvent: vi.fn() }));
    const source = MockEventSource.instances[0];

    expect(source.url).toMatch(/\/api\/v1\/quests\/events$/);
    expect(source.withCredentials).toBe(true);
    expect(result.current.status).toBe('reconnecting');

    act(() => source.onopen?.());
    expect(result.current.status).toBe('connected');

    act(() => source.onerror?.());
    expect(result.current.status).toBe('reconnecting');

    source.readyState = MockEventSource.CLOSED;
    act(() => source.onerror?.());
    expect(result.current.status).toBe('disconnected');
  });

  it('debounces a burst of events into a single callback (~150ms)', () => {
    const onEvent = vi.fn();
    renderHook(() => useQuestEventStream({ onEvent }));
    const source = MockEventSource.instances[0];

    act(() => {
      source.emit('quest.created');
      source.emit('quest.updated');
      source.emit('step.changed');
    });
    act(() => {
      vi.advanceTimersByTime(149);
    });
    expect(onEvent).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(2);
    });
    expect(onEvent).toHaveBeenCalledTimes(1);
  });

  it('does not refetch for the connected handshake', () => {
    const onEvent = vi.fn();
    renderHook(() => useQuestEventStream({ onEvent }));

    act(() => {
      MockEventSource.instances[0].emit('connected');
      vi.advanceTimersByTime(500);
    });

    expect(onEvent).not.toHaveBeenCalled();
  });

  it('closes the connection and cancels pending refetches on unmount', () => {
    const onEvent = vi.fn();
    const { unmount } = renderHook(() => useQuestEventStream({ onEvent }));
    const source = MockEventSource.instances[0];

    act(() => source.emit('quest.deleted'));
    unmount();
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(source.close).toHaveBeenCalledTimes(1);
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('does not connect while disabled', () => {
    const { result } = renderHook(() => useQuestEventStream({ onEvent: vi.fn(), enabled: false }));

    expect(MockEventSource.instances).toHaveLength(0);
    expect(result.current.status).toBe('disconnected');
  });
});
