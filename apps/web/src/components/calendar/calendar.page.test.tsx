import { ToastViewport } from '@components/common/toast-viewport.component';
import { ToastProvider } from '@core/toast/toast.context';
import { useCalendarQuests } from '@domain/calendar/use-calendar-quests.use-case';
import type { Quest } from '@domain/model/quest.model';
import { useCreateQuest } from '@domain/quests/use-create-quest.use-case';
import { useQuestDetail } from '@domain/quests/use-quest-detail.use-case';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CalendarPage from './calendar.page';

vi.mock('@domain/calendar/use-calendar-quests.use-case', () => ({ useCalendarQuests: vi.fn() }));
vi.mock('@domain/quests/use-create-quest.use-case', () => ({ useCreateQuest: vi.fn() }));
vi.mock('@domain/quests/use-quest-detail.use-case', () => ({ useQuestDetail: vi.fn() }));
vi.mock('@core/pomodoro/pomodoro.context', () => ({ useOptionalPomodoro: () => null }));

const mkQuest = (overrides: Partial<Quest>): Quest => ({
  id: 'q_1',
  title: 'Enfrentar o dragão',
  description: 'd',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const SCHEDULED = mkQuest({ id: 'q_due', title: 'Entregar relatório', dueDate: '2026-06-10T23:59:59.000Z' });
const FLOATING = mkQuest({ id: 'q_free', title: 'Estudar grimório', dueDate: null });

const refetch = vi.fn();
const moveDueDate = vi.fn();
const createQuest = vi.fn();

const dataTransfer = (id: string) => ({
  data: { 'text/plain': id } as Record<string, string>,
  setData(key: string, value: string) {
    this.data[key] = value;
  },
  getData(key: string) {
    return this.data[key];
  },
  effectAllowed: 'move',
  dropEffect: 'move',
});

const renderCalendar = () =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <CalendarPage />
        <ToastViewport />
      </ToastProvider>
    </MemoryRouter>,
  );

const day = (isoDate: string) => document.querySelector(`[data-date="${isoDate}"]`) as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  refetch.mockReset();
  moveDueDate.mockReset().mockResolvedValue(true);
  createQuest.mockReset().mockResolvedValue({ id: 'q_new' });
  vi.mocked(useCalendarQuests).mockReturnValue({
    scheduled: [SCHEDULED],
    unscheduled: [FLOATING],
    isLoading: false,
    error: null,
    refetch,
    moveDueDate,
  });
  vi.mocked(useCreateQuest).mockReturnValue({ createQuest, isLoading: false, error: null });
  vi.mocked(useQuestDetail).mockReturnValue({
    quest: null,
    events: [],
    isLoading: false,
    error: null,
    addStep: vi.fn(),
    toggleStep: vi.fn(),
    removeStep: vi.fn(),
    updateDueDate: vi.fn(),
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('CalendarPage', () => {
  it('renders the current month with weekday headers and the quests on their due day', () => {
    renderCalendar();

    expect(screen.getByRole('heading', { name: 'junho 2026' })).toBeInTheDocument();
    expect(within(day('2026-06-10')).getByRole('button', { name: 'Entregar relatório' })).toBeInTheDocument();
    expect(within(day('2026-06-11')).queryByRole('button', { name: 'Entregar relatório' })).not.toBeInTheDocument();
    expect(day('2026-06-15')).toHaveClass('qb-calendar__day--today');
    // the grid also shows the trailing/leading days of the neighbouring months
    expect(day('2026-05-31')).toHaveClass('qb-calendar__day--outside');
    expect(screen.getByRole('complementary', { name: 'Sem prazo' })).toHaveTextContent('Estudar grimório');
  });

  it('navigates between months and back to today', async () => {
    const user = userEvent.setup();
    renderCalendar();

    await user.click(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(screen.getByRole('heading', { name: 'julho 2026' })).toBeInTheDocument();
    const lastRange = vi.mocked(useCalendarQuests).mock.calls.at(-1)?.[0];
    expect(lastRange?.from).toBe('2026-06-28T00:00:00.000Z');

    await user.click(screen.getByRole('button', { name: 'Mês anterior' }));
    await user.click(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(screen.getByRole('heading', { name: 'maio 2026' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hoje' }));
    expect(screen.getByRole('heading', { name: 'junho 2026' })).toBeInTheDocument();
  });

  it('moves a quest between days by drag and drop with end-of-day UTC', async () => {
    renderCalendar();
    const transfer = dataTransfer('q_due');
    const chip = within(day('2026-06-10')).getByRole('button', { name: 'Entregar relatório' });

    fireEvent.dragStart(chip, { dataTransfer: transfer });
    fireEvent.dragOver(day('2026-06-20'), { dataTransfer: transfer });
    await act(async () => {
      fireEvent.drop(day('2026-06-20'), { dataTransfer: transfer });
    });

    expect(moveDueDate).toHaveBeenCalledWith('q_due', '2026-06-20T23:59:59.000Z');
    expect(screen.getByText('Prazo atualizado: movida para 20/06/2026.')).toBeInTheDocument();
  });

  it('schedules a quest dragged from the "Sem prazo" sidebar onto a day', async () => {
    renderCalendar();
    const transfer = dataTransfer('q_free');
    const chip = within(screen.getByRole('complementary', { name: 'Sem prazo' })).getByRole('button', {
      name: 'Estudar grimório',
    });

    fireEvent.dragStart(chip, { dataTransfer: transfer });
    await act(async () => {
      fireEvent.drop(day('2026-06-03'), { dataTransfer: transfer });
    });

    expect(moveDueDate).toHaveBeenCalledWith('q_free', '2026-06-03T23:59:59.000Z');
  });

  it('removes the due date when a day card is dropped back on the "Sem prazo" sidebar', async () => {
    renderCalendar();
    const transfer = dataTransfer('q_due');
    const sidebar = screen.getByRole('complementary', { name: 'Sem prazo' });

    fireEvent.dragOver(sidebar, { dataTransfer: transfer });
    await act(async () => {
      fireEvent.drop(sidebar, { dataTransfer: transfer });
    });

    expect(moveDueDate).toHaveBeenCalledWith('q_due', null);
    expect(screen.getByText('Prazo atualizado: missão sem prazo.')).toBeInTheDocument();
  });

  it('reports a rollback with a toast and an aria-live announcement when the update fails', async () => {
    moveDueDate.mockResolvedValue(false);
    renderCalendar();
    const transfer = dataTransfer('q_due');

    await act(async () => {
      fireEvent.drop(day('2026-06-20'), { dataTransfer: transfer });
    });

    const message = 'Não foi possível alterar o prazo. A alteração foi revertida.';
    expect(screen.getAllByText(message).length).toBeGreaterThanOrEqual(2); // toast + live region
  });

  it('opens the shared detail drawer when a card is clicked', async () => {
    const user = userEvent.setup();
    renderCalendar();

    await user.click(screen.getByRole('button', { name: 'Entregar relatório' }));

    expect(vi.mocked(useQuestDetail)).toHaveBeenLastCalledWith('q_due', expect.any(Function), 0);
  });

  it('creates a quest from the "+" button with the day pre-filled as dd/mm/aaaa', async () => {
    const user = userEvent.setup();
    renderCalendar();

    await user.click(screen.getByRole('button', { name: 'Adicionar missão em 25/06/2026' }));

    expect(screen.getByRole('heading', { name: 'Nova missão' })).toBeInTheDocument();
    expect(screen.getByDisplayValue('25/06/2026')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Título da missão'), 'Planejar sprint');
    await user.type(screen.getByLabelText('Descrição'), 'Reunião de planejamento');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(createQuest).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Planejar sprint', dueDate: '2026-06-25T23:59:59.000Z' }),
    );
    expect(refetch).toHaveBeenCalled();
  });

  it('shows load errors', () => {
    vi.mocked(useCalendarQuests).mockReturnValue({
      scheduled: [],
      unscheduled: [],
      isLoading: false,
      error: new Error('Falha ao carregar o calendário') as never,
      refetch,
      moveDueDate,
    });
    renderCalendar();

    expect(screen.getByRole('alert')).toHaveTextContent('Falha ao carregar o calendário');
  });

  it('shows the time on chips with an explicit time and keeps the plain title accessible name', () => {
    vi.mocked(useCalendarQuests).mockReturnValue({
      scheduled: [SCHEDULED, mkQuest({ id: 'q_timed', title: 'Reunião', dueDate: '2026-06-12T14:30:00.000Z' })],
      unscheduled: [],
      isLoading: false,
      error: null,
      refetch,
      moveDueDate,
    });
    renderCalendar();

    const timed = within(day('2026-06-12')).getByRole('button', { name: 'Reunião' });
    expect(timed).toHaveTextContent('14:30 · Reunião');
    expect(within(day('2026-06-10')).getByRole('button', { name: 'Entregar relatório' })).toHaveTextContent(
      /^Entregar relatório$/,
    );
  });

  it('preserves the time of day when a timed quest is dragged to another day', async () => {
    vi.mocked(useCalendarQuests).mockReturnValue({
      scheduled: [mkQuest({ id: 'q_timed', title: 'Reunião', dueDate: '2026-06-12T14:30:00.000Z' })],
      unscheduled: [FLOATING],
      isLoading: false,
      error: null,
      refetch,
      moveDueDate,
    });
    renderCalendar();

    await act(async () => {
      fireEvent.drop(day('2026-06-18'), { dataTransfer: dataTransfer('q_timed') });
    });
    expect(moveDueDate).toHaveBeenLastCalledWith('q_timed', '2026-06-18T14:30:00.000Z');

    // quests from the "Sem prazo" sidebar have no time: they end at 23:59:59
    await act(async () => {
      fireEvent.drop(day('2026-06-19'), { dataTransfer: dataTransfer('q_free') });
    });
    expect(moveDueDate).toHaveBeenLastCalledWith('q_free', '2026-06-19T23:59:59.000Z');
  });
});
