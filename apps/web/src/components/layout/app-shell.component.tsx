import { ShortcutsHelpModal } from '@components/common/shortcuts-help-modal.component';
import { PomodoroWidget } from '@components/pomodoro/pomodoro-widget.component';
import { useBoardShortcuts } from '@components/quests/use-board-shortcuts';
import { PomodoroProvider, usePomodoro } from '@core/pomodoro/pomodoro.context';
import { useRealtimeStatus } from '@core/realtime/realtime.context';
import type { StreamStatus } from '@core/realtime/use-quest-event-stream';
import { useTheme } from '@core/theme/use-theme';
import { useState } from 'react';
import { RiMoonLine, RiSunLine } from 'react-icons/ri';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';

const STATUS_LABEL: Record<StreamStatus, string> = {
  connected: 'Sincronização em tempo real ativa',
  reconnecting: 'Reconectando à sincronização em tempo real…',
  disconnected: 'Sincronização em tempo real desconectada',
};

const ShellContent = () => {
  const { isDark, toggleTheme } = useTheme();
  const status = useRealtimeStatus();
  const pomodoro = usePomodoro();
  const navigate = useNavigate();
  const location = useLocation();
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // Global shortcuts. Page-specific ones (N, /, T, Esc) are registered by the pages themselves.
  useBoardShortcuts({
    onHelp: () => setIsHelpOpen(true),
    onToggleView: () => navigate(location.pathname.startsWith('/calendar') ? '/' : '/calendar'),
    onPomodoro: pomodoro.toggleExpanded,
  });

  return (
    <>
      <header className="qb-shell__bar">
        <nav aria-label="Navegação principal" className="qb-shell__nav">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `qb-shell__link ${isActive ? 'qb-shell__link--active' : ''}`}>
            Quadro
          </NavLink>
          <NavLink
            to="/calendar"
            className={({ isActive }) => `qb-shell__link ${isActive ? 'qb-shell__link--active' : ''}`}>
            Calendário
          </NavLink>
        </nav>
        <div className="qb-shell__actions">
          <output
            className={`qb-shell__status qb-shell__status--${status}`}
            aria-label={STATUS_LABEL[status]}
            title={STATUS_LABEL[status]}
          />
          <button
            type="button"
            className="qb-shell__icon-button"
            aria-label="Atalhos de teclado"
            onClick={() => setIsHelpOpen(true)}>
            ?
          </button>
          <button
            type="button"
            className="qb-shell__icon-button"
            aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
            onClick={toggleTheme}>
            {isDark ? <RiSunLine aria-hidden="true" /> : <RiMoonLine aria-hidden="true" />}
          </button>
        </div>
      </header>

      <Outlet />
      <PomodoroWidget />
      <ShortcutsHelpModal opened={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </>
  );
};

/** Persistent layout for authenticated pages: navigation, theme, live-sync status, shortcuts help and Pomodoro. */
export const AppShell = () => (
  <PomodoroProvider>
    <ShellContent />
  </PomodoroProvider>
);
