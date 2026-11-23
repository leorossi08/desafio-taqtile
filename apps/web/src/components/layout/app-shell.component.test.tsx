import { useOptionalAuth } from '@core/auth/auth.context';
import { ToastProvider } from '@core/toast/toast.context';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './app-shell.component';

vi.mock('@core/auth/auth.context', () => ({ useOptionalAuth: vi.fn(() => null) }));
vi.mock('@domain/quests/use-pomodoro-quest-options.use-case', () => ({ usePomodoroQuestOptions: () => [] }));
vi.mock('@core/realtime/realtime.context', () => ({
  useRealtimeStatus: vi.fn(() => 'connected'),
  useRealtimeRefresh: vi.fn(),
}));
import { useRealtimeStatus } from '@core/realtime/realtime.context';

const renderShell = (initialUrl = '/') =>
  render(
    <MemoryRouter initialEntries={[initialUrl]}>
      <ToastProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<h1>Página do Quadro</h1>} />
            <Route path="/calendar" element={<h1>Página do Calendário</h1>} />
          </Route>
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
  vi.mocked(useOptionalAuth).mockReturnValue(null);
  vi.mocked(useRealtimeStatus).mockReturnValue('connected');
});

describe('AppShell', () => {
  it('renders navigation between the board and the calendar', async () => {
    const user = userEvent.setup();
    renderShell();

    expect(screen.getByText('Página do Quadro')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quadro' })).toHaveClass('qb-shell__link--active');

    await user.click(screen.getByRole('link', { name: 'Calendário' }));

    expect(screen.getByText('Página do Calendário')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Calendário' })).toHaveClass('qb-shell__link--active');
  });

  it('shows the realtime connection status discreetly', () => {
    vi.mocked(useRealtimeStatus).mockReturnValue('reconnecting');
    renderShell();

    expect(screen.getByRole('status', { name: 'Reconectando à sincronização em tempo real…' })).toBeInTheDocument();
  });

  it('toggles dark mode from the theme button', async () => {
    const user = userEvent.setup();
    renderShell();

    await user.click(screen.getByRole('button', { name: 'Ativar modo escuro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Ativar modo claro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('opens the shortcuts help from the button and from the ? key', async () => {
    const user = userEvent.setup();
    renderShell();

    await user.click(screen.getByRole('button', { name: 'Atalhos de teclado' }));
    expect(screen.getByRole('heading', { name: 'Atalhos de teclado' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Atalhos de teclado' })).not.toBeInTheDocument();

    await user.keyboard('?');
    expect(screen.getByRole('heading', { name: 'Atalhos de teclado' })).toBeInTheDocument();
  });

  it('toggles between board and calendar with C', async () => {
    const user = userEvent.setup();
    renderShell();

    await user.keyboard('c');
    expect(screen.getByText('Página do Calendário')).toBeInTheDocument();

    await user.keyboard('c');
    expect(screen.getByText('Página do Quadro')).toBeInTheDocument();
  });

  it('opens and closes the Pomodoro widget with P and keeps it across routes', async () => {
    const user = userEvent.setup();
    renderShell();

    await user.keyboard('p');
    expect(screen.getByRole('region', { name: 'Pomodoro' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Calendário' }));
    expect(screen.getByRole('region', { name: 'Pomodoro' })).toBeInTheDocument();

    await user.keyboard('p');
    expect(screen.queryByRole('region', { name: 'Pomodoro' })).not.toBeInTheDocument();
  });
});
