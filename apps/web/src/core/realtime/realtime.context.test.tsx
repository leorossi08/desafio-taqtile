import { useOptionalAuth } from '@core/auth/auth.context';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RealtimeProvider, useRealtimeRefresh, useRealtimeStatus } from './realtime.context';

vi.mock('@core/auth/auth.context', () => ({ useOptionalAuth: vi.fn() }));
const useOptionalAuthMock = vi.mocked(useOptionalAuth);

const sources: Array<{ listeners: Map<string, () => void>; close: () => void }> = [];

class FakeEventSource {
  static CLOSED = 2;
  readyState = 0;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  listeners = new Map<string, () => void>();
  close = vi.fn();
  constructor() {
    sources.push(this);
  }
  addEventListener(type: string, listener: () => void) {
    this.listeners.set(type, listener);
  }
}

const Consumer = ({ onRefresh }: { onRefresh: () => void }) => {
  useRealtimeRefresh(onRefresh);
  return <span>{useRealtimeStatus()}</span>;
};

beforeEach(() => {
  sources.length = 0;
  vi.stubGlobal('EventSource', FakeEventSource);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('RealtimeProvider', () => {
  it('notifies subscribers once per burst of server events while logged in', () => {
    useOptionalAuthMock.mockReturnValue({ player: { id: 'p_1' } } as never);
    const onRefresh = vi.fn();
    render(
      <RealtimeProvider>
        <Consumer onRefresh={onRefresh} />
      </RealtimeProvider>,
    );

    act(() => {
      sources[0].listeners.get('quest.created')?.();
      sources[0].listeners.get('quest.updated')?.();
      vi.advanceTimersByTime(200);
    });

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('stops notifying a subscriber after it unmounts', () => {
    useOptionalAuthMock.mockReturnValue({ player: { id: 'p_1' } } as never);
    const onRefresh = vi.fn();
    const { rerender } = render(
      <RealtimeProvider>
        <Consumer onRefresh={onRefresh} />
      </RealtimeProvider>,
    );

    rerender(<RealtimeProvider>{null}</RealtimeProvider>);
    act(() => {
      sources[0].listeners.get('quest.updated')?.();
      vi.advanceTimersByTime(200);
    });

    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('does not open a connection for anonymous visitors', () => {
    useOptionalAuthMock.mockReturnValue({ player: null } as never);
    const { container } = render(
      <RealtimeProvider>
        <Consumer onRefresh={vi.fn()} />
      </RealtimeProvider>,
    );

    expect(sources).toHaveLength(0);
    expect(container).toHaveTextContent('disconnected');
  });

  it('is a harmless no-op outside the provider', () => {
    const { container } = render(<Consumer onRefresh={vi.fn()} />);

    expect(container).toHaveTextContent('disconnected');
  });
});
