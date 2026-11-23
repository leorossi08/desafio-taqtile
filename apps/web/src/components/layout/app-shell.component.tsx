import { LanguageSwitcher } from '@components/common/language-switcher.component';
import { ShortcutsHelpModal } from '@components/common/shortcuts-help-modal.component';
import { PomodoroWidget } from '@components/pomodoro/pomodoro-widget.component';
import { useBoardShortcuts } from '@components/quests/use-board-shortcuts';
import { useI18n } from '@core/i18n/i18n.context';
import { PomodoroProvider, usePomodoro } from '@core/pomodoro/pomodoro.context';
import { useRealtimeStatus } from '@core/realtime/realtime.context';
import type { StreamStatus } from '@core/realtime/use-quest-event-stream';
import { useTheme } from '@core/theme/use-theme';
import { useState } from 'react';
import { RiMoonLine, RiSunLine } from 'react-icons/ri';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';

const ShellContent = () => {
  const { t } = useI18n();
  const { isDark, toggleTheme } = useTheme();
  const status = useRealtimeStatus();
  const pomodoro = usePomodoro();
  const navigate = useNavigate();
  const location = useLocation();
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const statusLabel: Record<StreamStatus, string> = {
    connected: t.shell.syncConnected,
    reconnecting: t.shell.syncReconnecting,
    disconnected: t.shell.syncDisconnected,
  };

  // Global shortcuts. Page-specific ones (N, /, T, Esc) are registered by the pages themselves.
  useBoardShortcuts({
    onHelp: () => setIsHelpOpen(true),
    onToggleView: () => navigate(location.pathname.startsWith('/calendar') ? '/' : '/calendar'),
    onPomodoro: pomodoro.toggleExpanded,
  });

  return (
    <>
      <header className="qb-shell__bar">
        <nav aria-label={t.shell.mainNav} className="qb-shell__nav">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `qb-shell__link ${isActive ? 'qb-shell__link--active' : ''}`}>
            {t.shell.board}
          </NavLink>
          <NavLink
            to="/calendar"
            className={({ isActive }) => `qb-shell__link ${isActive ? 'qb-shell__link--active' : ''}`}>
            {t.shell.calendar}
          </NavLink>
        </nav>
        <div className="qb-shell__actions">
          <output
            className={`qb-shell__status qb-shell__status--${status}`}
            aria-label={statusLabel[status]}
            title={statusLabel[status]}
          />
          <LanguageSwitcher />
          <button
            type="button"
            className="qb-shell__icon-button"
            aria-label={t.shell.shortcuts}
            onClick={() => setIsHelpOpen(true)}>
            ?
          </button>
          <button
            type="button"
            className="qb-shell__icon-button"
            aria-label={isDark ? t.shell.lightMode : t.shell.darkMode}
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
