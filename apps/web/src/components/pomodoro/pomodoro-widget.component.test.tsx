import { PomodoroProvider } from '@core/pomodoro/pomodoro.context';
import { ToastProvider } from '@core/toast/toast.context';
import { createPomodoroSession } from '@data/pomodoro/pomodoro.datasource';
import type { Quest } from '@domain/model/quest.model';
import { usePomodoroQuestOptions } from '@domain/quests/use-pomodoro-quest-options.use-case';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PomodoroWidget } from './pomodoro-widget.component';

vi.mock('@data/pomodoro/pomodoro.datasource', () => ({ createPomodoroSession: vi.fn() }));
vi.mock('@core/pomodoro/beep', () => ({ playBeep: vi.fn() }));
vi.mock('@domain/quests/use-pomodoro-quest-options.use-case', () => ({ usePomodoroQuestOptions: vi.fn() }));

const QUEST: Quest = {
  id: 'q_1',
  title: 'Dragão',
  description: 'd',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const renderWidget = () =>
  render(
    <ToastProvider>
      <PomodoroProvider>
        <PomodoroWidget />
      </PomodoroProvider>
    </ToastProvider>,
  );

const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const expand = async (user: ReturnType<typeof setup>) => {
  await user.click(screen.getByRole('button', { name: /Abrir Pomodoro/ }));
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.mocked(usePomodoroQuestOptions).mockReturnValue([QUEST]);
  vi.mocked(createPomodoroSession).mockReset().mockResolvedValue({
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

describe('PomodoroWidget', () => {
  it('starts minimized as a pill with the remaining time and expands on click', async () => {
    const user = setup();
    renderWidget();

    expect(screen.getByRole('button', { name: 'Abrir Pomodoro, 25:00 restantes' })).toHaveTextContent('🍅 25:00');
    expect(screen.queryByRole('region', { name: 'Pomodoro' })).not.toBeInTheDocument();

    await expand(user);
    expect(screen.getByRole('region', { name: 'Pomodoro' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Minimizar Pomodoro' }));
    expect(screen.getByRole('button', { name: /Abrir Pomodoro/ })).toBeInTheDocument();
  });

  it('starts, pauses, resumes, resets and skips', async () => {
    const user = setup();
    renderWidget();
    await expand(user);

    await user.click(screen.getByRole('button', { name: 'Iniciar' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(screen.getByLabelText('Tempo restante')).toHaveTextContent('24:57');

    await user.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(screen.getByRole('button', { name: 'Retomar' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reiniciar' }));
    expect(screen.getByLabelText('Tempo restante')).toHaveTextContent('25:00');
    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pular' }));
    expect(screen.getByRole('button', { name: 'Pausa curta' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Tempo restante')).toHaveTextContent('05:00');
  });

  it('switches modes manually', async () => {
    const user = setup();
    renderWidget();
    await expand(user);

    await user.click(screen.getByRole('button', { name: 'Pausa longa' }));

    expect(screen.getByLabelText('Tempo restante')).toHaveTextContent('15:00');
  });

  it('links a quest and saves the finished cycle through POST /pomodoro/sessions', async () => {
    const user = setup();
    renderWidget();
    await expand(user);

    await user.selectOptions(screen.getByLabelText('Missão em foco'), 'q_1');
    await user.click(screen.getByRole('button', { name: 'Iniciar' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500 * 1000 + 500);
    });

    expect(createPomodoroSession).toHaveBeenCalledWith({ mode: 'work', durationSeconds: 1500, questId: 'q_1' });
    expect(screen.getByRole('button', { name: 'Pausa curta' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('lets the user customize durations and mute the sound', async () => {
    const user = setup();
    renderWidget();
    await expand(user);

    await user.click(screen.getByRole('button', { name: 'Durações' }));
    const focusInput = screen.getByLabelText('Foco (min)');
    await user.clear(focusInput);
    await user.type(focusInput, '30');

    expect(screen.getByLabelText('Tempo restante')).toHaveTextContent('30:00');
    expect(JSON.parse(localStorage.getItem('qb:pomodoro:durations') ?? '{}').work).toBe(30);

    await user.click(screen.getByRole('button', { name: 'Silenciar som' }));
    expect(screen.getByRole('button', { name: 'Ativar som' })).toHaveAttribute('aria-pressed', 'true');
  });
});
