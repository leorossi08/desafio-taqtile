import { useI18n } from '@core/i18n/i18n.context';
import { useToast } from '@core/toast/toast.context';
import { createPomodoroSession } from '@data/pomodoro/pomodoro.datasource';
import type { PomodoroMode } from '@domain/model/pomodoro.model';
import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { playBeep } from './beep';

export type PomodoroStatus = 'idle' | 'running' | 'paused';
export type PomodoroDurations = Record<PomodoroMode, number>; // minutes

export interface LinkedQuest {
  id: string;
  title: string;
}

export const DEFAULT_DURATIONS: PomodoroDurations = { work: 25, short_break: 5, long_break: 15 };
export const POMODORO_MODE_LABEL: Record<PomodoroMode, string> = {
  work: 'Foco',
  short_break: 'Pausa curta',
  long_break: 'Pausa longa',
};
const DURATIONS_KEY = 'qb:pomodoro:durations';
const MUTED_KEY = 'qb:pomodoro:muted';
const CYCLES_BEFORE_LONG_BREAK = 4;
const TICK_MS = 250;

export interface PomodoroContextValue {
  mode: PomodoroMode;
  status: PomodoroStatus;
  remainingSeconds: number;
  durations: PomodoroDurations;
  linkedQuest: LinkedQuest | null;
  isMuted: boolean;
  isExpanded: boolean;
  completedFocusCycles: number;
  start: () => void;
  pause: () => void;
  reset: () => void;
  skip: () => void;
  selectMode: (mode: PomodoroMode) => void;
  setDurations: (durations: PomodoroDurations) => void;
  linkQuest: (quest: LinkedQuest | null) => void;
  /** Links the quest, switches to focus mode and starts the timer. */
  focusQuest: (quest: LinkedQuest) => void;
  toggleMute: () => void;
  setExpanded: (expanded: boolean) => void;
  toggleExpanded: () => void;
}

const PomodoroContext = createContext<PomodoroContextValue | null>(null);

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function readDurations(): PomodoroDurations {
  try {
    const raw = JSON.parse(localStorage.getItem(DURATIONS_KEY) ?? 'null') as Partial<PomodoroDurations> | null;
    const valid = (value: unknown, fallback: number) =>
      typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 180 ? Math.floor(value) : fallback;
    return {
      work: valid(raw?.work, DEFAULT_DURATIONS.work),
      short_break: valid(raw?.short_break, DEFAULT_DURATIONS.short_break),
      long_break: valid(raw?.long_break, DEFAULT_DURATIONS.long_break),
    };
  } catch {
    return DEFAULT_DURATIONS;
  }
}

export function PomodoroProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const { t } = useI18n();
  const [durations, setDurationsState] = useState<PomodoroDurations>(readDurations);
  const [mode, setMode] = useState<PomodoroMode>('work');
  const [status, setStatus] = useState<PomodoroStatus>('idle');
  const [remainingSeconds, setRemainingSeconds] = useState(durations.work * 60);
  const [linkedQuest, setLinkedQuest] = useState<LinkedQuest | null>(null);
  const [isMuted, setIsMuted] = useState(() => localStorage.getItem(MUTED_KEY) === '1');
  const [isExpanded, setExpanded] = useState(false);
  const [completedFocusCycles, setCompletedFocusCycles] = useState(0);

  const endsAtRef = useRef(0);
  const live = useRef({ mode, durations, linkedQuest, isMuted, completedFocusCycles });
  live.current = { mode, durations, linkedQuest, isMuted, completedFocusCycles };

  const goToMode = useCallback((next: PomodoroMode, nextDurations?: PomodoroDurations) => {
    setMode(next);
    setStatus('idle');
    setRemainingSeconds((nextDurations ?? live.current.durations)[next] * 60);
  }, []);

  const nextModeAfter = (finished: PomodoroMode, focusCycles: number): PomodoroMode => {
    if (finished !== 'work') {
      return 'work';
    }
    return focusCycles % CYCLES_BEFORE_LONG_BREAK === 0 ? 'long_break' : 'short_break';
  };

  const complete = useCallback(async () => {
    const {
      mode: finished,
      durations: current,
      linkedQuest: quest,
      isMuted: muted,
      completedFocusCycles: cycles,
    } = live.current;
    if (!muted) {
      playBeep();
    }
    const focusCycles = finished === 'work' ? cycles + 1 : cycles;
    if (finished === 'work') {
      setCompletedFocusCycles(focusCycles);
    }
    goToMode(nextModeAfter(finished, focusCycles));

    try {
      const session = await createPomodoroSession({
        mode: finished,
        durationSeconds: current[finished] * 60,
        questId: quest?.id,
      });
      showToast({
        message: finished === 'work' ? t.pomodoro.focusDone : t.pomodoro.breakDone,
      });
      for (const achievement of session.newlyUnlockedAchievements ?? []) {
        showToast({
          message: t.board.achievementUnlocked(t.achievements.catalog[achievement.code]?.title ?? achievement.title),
          durationMs: 8000,
        });
      }
    } catch {
      showToast({ message: t.pomodoro.saveFailed });
    }
  }, [goToMode, showToast, t]);

  // Wall-clock based countdown: stays accurate even when the browser throttles timers in background tabs.
  useEffect(() => {
    if (status !== 'running') {
      return;
    }
    const interval = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAtRef.current - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left === 0) {
        clearInterval(interval);
        void complete();
      }
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [status, complete]);

  // Show the countdown in the tab title.
  useEffect(() => {
    if (status === 'idle') {
      return;
    }
    const original = document.title;
    document.title = `${formatClock(remainingSeconds)} · ${t.pomodoro.modes[mode]} — ${t.pomodoro.titleTag}`;
    return () => {
      document.title = original;
    };
  }, [status, remainingSeconds, mode, t]);

  const start = useCallback(() => {
    if (remainingSeconds <= 0) {
      return;
    }
    endsAtRef.current = Date.now() + remainingSeconds * 1000;
    setStatus('running');
  }, [remainingSeconds]);

  const pause = useCallback(() => {
    if (status !== 'running') {
      return;
    }
    setRemainingSeconds(Math.max(0, Math.ceil((endsAtRef.current - Date.now()) / 1000)));
    setStatus('paused');
  }, [status]);

  const reset = useCallback(() => goToMode(live.current.mode), [goToMode]);

  const skip = useCallback(
    () =>
      goToMode(
        nextModeAfter(live.current.mode, live.current.completedFocusCycles + (live.current.mode === 'work' ? 1 : 0)),
      ),
    [goToMode],
  );

  const selectMode = useCallback((next: PomodoroMode) => goToMode(next), [goToMode]);

  const setDurations = useCallback(
    (next: PomodoroDurations) => {
      setDurationsState(next);
      localStorage.setItem(DURATIONS_KEY, JSON.stringify(next));
      if (status === 'idle') {
        setRemainingSeconds(next[mode] * 60);
      }
    },
    [status, mode],
  );

  const focusQuest = useCallback((quest: LinkedQuest) => {
    setLinkedQuest(quest);
    setMode('work');
    const seconds = live.current.durations.work * 60;
    setRemainingSeconds(seconds);
    endsAtRef.current = Date.now() + seconds * 1000;
    setStatus('running');
    setExpanded(true);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(previous => {
      localStorage.setItem(MUTED_KEY, previous ? '0' : '1');
      return !previous;
    });
  }, []);

  const toggleExpanded = useCallback(() => setExpanded(previous => !previous), []);

  const value = useMemo<PomodoroContextValue>(
    () => ({
      mode,
      status,
      remainingSeconds,
      durations,
      linkedQuest,
      isMuted,
      isExpanded,
      completedFocusCycles,
      start,
      pause,
      reset,
      skip,
      selectMode,
      setDurations,
      linkQuest: setLinkedQuest,
      focusQuest,
      toggleMute,
      setExpanded,
      toggleExpanded,
    }),
    [
      mode,
      status,
      remainingSeconds,
      durations,
      linkedQuest,
      isMuted,
      isExpanded,
      completedFocusCycles,
      start,
      pause,
      reset,
      skip,
      selectMode,
      setDurations,
      focusQuest,
      toggleMute,
      toggleExpanded,
    ],
  );

  return <PomodoroContext.Provider value={value}>{children}</PomodoroContext.Provider>;
}

export function usePomodoro(): PomodoroContextValue {
  const context = useContext(PomodoroContext);
  if (!context) {
    throw new Error('usePomodoro must be used within a PomodoroProvider');
  }
  return context;
}

/** For components that can render without the shell (e.g. isolated tests). */
export function useOptionalPomodoro(): PomodoroContextValue | null {
  return useContext(PomodoroContext);
}
