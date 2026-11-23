import { ToastProvider, useToast } from '@core/toast/toast.context';
import { createPomodoroSession } from '@data/pomodoro/pomodoro.datasource';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PomodoroProvider, formatClock, usePomodoro } from './pomodoro.context';

vi.mock('@data/pomodoro/pomodoro.datasource', () => ({ createPomodoroSession: vi.fn() }));
vi.mock('./beep', () => ({ playBeep: vi.fn() }));
const createSessionMock = vi.mocked(createPomodoroSession);

const wrapper = ({ children }: { children: ReactNode }) => (
  <ToastProvider>
    <PomodoroProvider>{children}</PomodoroProvider>
  </ToastProvider>
);

const setup = () => renderHook(() => ({ pomodoro: usePomodoro(), toasts: useToast().toasts }), { wrapper });

const advance = async (ms: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};

beforeEach(() => {
  localStorage.clear();
  document.title = 'Quest Board';
  vi.useFakeTimers();
  createSessionMock.mockReset().mockResolvedValue({
    id: 'pm_1',
    mode: 'work',
    durationSeconds: 1500,
    completedAt: '2026-01-01T00:00:00.000Z',
    newlyUnlockedAchievements: [],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('formatClock', () => {
  it('formats seconds as mm:ss', () => {
    expect(formatClock(1500)).toBe('25:00');
    expect(formatClock(59)).toBe('00:59');
    expect(formatClock(-5)).toBe('00:00');
  });
});

describe('PomodoroProvider', () => {
  it('starts idle in focus mode with 25 minutes', () => {
    const { result } = setup();

    expect(result.current.pomodoro.mode).toBe('work');
    expect(result.current.pomodoro.status).toBe('idle');
    expect(result.current.pomodoro.remainingSeconds).toBe(1500);
  });

  it('counts down, pauses, resumes and resets', async () => {
    const { result } = setup();

    act(() => result.current.pomodoro.start());
    await advance(5000);
    expect(result.current.pomodoro.status).toBe('running');
    expect(result.current.pomodoro.remainingSeconds).toBe(1495);

    act(() => result.current.pomodoro.pause());
    expect(result.current.pomodoro.status).toBe('paused');
    await advance(10_000);
    expect(result.current.pomodoro.remainingSeconds).toBe(1495);

    act(() => result.current.pomodoro.start());
    await advance(5000);
    expect(result.current.pomodoro.remainingSeconds).toBe(1490);

    act(() => result.current.pomodoro.reset());
    expect(result.current.pomodoro.status).toBe('idle');
    expect(result.current.pomodoro.remainingSeconds).toBe(1500);
  });

  it('shows the countdown in the document title and restores it afterwards', async () => {
    const { result } = setup();

    act(() => result.current.pomodoro.start());
    await advance(2000);
    expect(document.title).toBe('24:58 · Foco — Quest Board');

    act(() => result.current.pomodoro.reset());
    expect(document.title).toBe('Quest Board');
  });

  it('persists a finished focus cycle linked to a quest and moves on to a short break', async () => {
    const { result } = setup();

    act(() => result.current.pomodoro.linkQuest({ id: 'q_1', title: 'Dragão' }));
    act(() => result.current.pomodoro.start());
    await advance(1500 * 1000 + 500);

    expect(createSessionMock).toHaveBeenCalledWith({ mode: 'work', durationSeconds: 1500, questId: 'q_1' });
    expect(result.current.pomodoro.mode).toBe('short_break');
    expect(result.current.pomodoro.status).toBe('idle');
    expect(result.current.pomodoro.remainingSeconds).toBe(300);
    expect(result.current.pomodoro.completedFocusCycles).toBe(1);
    expect(result.current.toasts.map(t => t.message)).toContain('Ciclo de foco concluído! 🍅 Hora de uma pausa.');
  });

  it('celebrates achievements unlocked by a finished cycle', async () => {
    createSessionMock.mockResolvedValue({
      id: 'pm_4',
      mode: 'work',
      durationSeconds: 1500,
      completedAt: '2026-01-01T00:00:00.000Z',
      newlyUnlockedAchievements: [{ code: 'iron_focus', title: 'Foco de Ferro', description: 'd', unlocked: true }],
    });
    const { result } = setup();

    act(() => result.current.pomodoro.start());
    await advance(1500 * 1000 + 500);

    expect(result.current.toasts.map(t => t.message)).toContain('🏆 Conquista desbloqueada: Foco de Ferro!');
  });

  it('takes a long break after every 4th focus cycle', async () => {
    const { result } = setup();

    for (let cycle = 1; cycle <= 4; cycle++) {
      act(() => result.current.pomodoro.selectMode('work'));
      act(() => result.current.pomodoro.start());
      await advance(1500 * 1000 + 500);
    }

    expect(result.current.pomodoro.mode).toBe('long_break');
    expect(result.current.pomodoro.remainingSeconds).toBe(900);
  });

  it('skip moves to the next mode without persisting anything', async () => {
    const { result } = setup();

    act(() => result.current.pomodoro.skip());

    expect(createSessionMock).not.toHaveBeenCalled();
    expect(result.current.pomodoro.mode).toBe('short_break');
    act(() => result.current.pomodoro.skip());
    expect(result.current.pomodoro.mode).toBe('work');
  });

  it('keeps counting even if saving the session fails, and warns the user', async () => {
    createSessionMock.mockRejectedValue(new Error('offline'));
    const { result } = setup();

    act(() => result.current.pomodoro.start());
    await advance(1500 * 1000 + 500);

    expect(result.current.pomodoro.mode).toBe('short_break');
    expect(result.current.toasts.map(t => t.message)).toContain(
      'O ciclo terminou, mas não foi possível salvá-lo no servidor.',
    );
  });

  it('focusQuest links the quest, switches to focus and starts the timer', async () => {
    const { result } = setup();
    act(() => result.current.pomodoro.selectMode('long_break'));

    act(() => result.current.pomodoro.focusQuest({ id: 'q_9', title: 'Foco' }));

    expect(result.current.pomodoro.linkedQuest).toEqual({ id: 'q_9', title: 'Foco' });
    expect(result.current.pomodoro.mode).toBe('work');
    expect(result.current.pomodoro.status).toBe('running');
    expect(result.current.pomodoro.isExpanded).toBe(true);
  });

  it('persists custom durations and the mute preference in localStorage', () => {
    const first = setup();
    act(() => first.result.current.pomodoro.setDurations({ work: 50, short_break: 10, long_break: 20 }));
    act(() => first.result.current.pomodoro.toggleMute());
    expect(first.result.current.pomodoro.remainingSeconds).toBe(3000);
    first.unmount();

    const second = setup();
    expect(second.result.current.pomodoro.durations.work).toBe(50);
    expect(second.result.current.pomodoro.remainingSeconds).toBe(3000);
    expect(second.result.current.pomodoro.isMuted).toBe(true);
  });

  it('ignores corrupted stored durations', () => {
    localStorage.setItem('qb:pomodoro:durations', '{"work": -3, "short_break": "x"}');

    const { result } = setup();

    expect(result.current.pomodoro.durations).toEqual({ work: 25, short_break: 5, long_break: 15 });
  });

  it('throws when used outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => usePomodoro())).toThrow('usePomodoro must be used within a PomodoroProvider');
    spy.mockRestore();
  });
});
