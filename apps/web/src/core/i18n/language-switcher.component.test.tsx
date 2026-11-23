import { LanguageSwitcher } from '@components/common/language-switcher.component';
import { AppShell } from '@components/layout/app-shell.component';
import QuestBoardPage from '@components/quests/quest-board.page';
import { ToastProvider } from '@core/toast/toast.context';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider, LOCALE_STORAGE_KEY, useI18n } from './i18n.context';
import { TRANSLATIONS } from './translations';

vi.mock('@core/auth/auth.context', () => ({ useOptionalAuth: vi.fn(() => null) }));
vi.mock('@core/realtime/realtime.context', () => ({
  useRealtimeStatus: () => 'connected',
  useRealtimeRefresh: vi.fn(),
}));
vi.mock('@domain/quests/use-pomodoro-quest-options.use-case', () => ({ usePomodoroQuestOptions: () => [] }));
vi.mock('@domain/quests/use-quest-board-columns.use-case', () => {
  const column = { quests: [], count: 0, hasNextPage: false, isLoadingMore: false };
  return {
    COLUMN_PAGE_SIZE: 20,
    useQuestBoardColumns: () => ({
      columns: { open: column, in_progress: column, resolved: column },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      loadMore: vi.fn(),
    }),
  };
});
vi.mock('@domain/player/use-player-progress.use-case', () => ({
  usePlayerProgress: () => ({
    progress: {
      totalXp: 0,
      level: 1,
      currentLevelXp: 0,
      progressPercent: 0,
      countsByStatus: { open: 0, inProgress: 0, resolved: 0 },
      overdueCount: 0,
      currentStreakDays: 3,
      longestStreakDays: 3,
      achievements: [{ code: 'first_blood', title: 'Primeira Vitória', description: 'd', unlocked: false }],
    },
    error: null,
    refetch: vi.fn(),
  }),
}));
vi.mock('@domain/quests/use-create-quest.use-case', () => ({
  useCreateQuest: () => ({ createQuest: vi.fn(), isLoading: false, error: null }),
}));
vi.mock('@domain/quests/use-update-quest.use-case', () => ({
  useUpdateQuest: () => ({ updateQuest: vi.fn(), isLoading: false, error: null }),
}));
vi.mock('@domain/quests/use-delete-quest.use-case', () => ({
  useDeleteQuest: () => ({ deleteQuest: vi.fn(), isLoading: false, error: null }),
}));
vi.mock('@domain/quests/use-restore-quest.use-case', () => ({
  useRestoreQuest: () => ({ restoreQuest: vi.fn(), isLoading: false, error: null }),
}));
vi.mock('@domain/quests/use-quest-detail.use-case', () => ({
  useQuestDetail: () => ({
    quest: null,
    events: [],
    isLoading: false,
    error: null,
    addStep: vi.fn(),
    toggleStep: vi.fn(),
    removeStep: vi.fn(),
    updateDueDate: vi.fn(),
  }),
}));
vi.mock('@domain/quests/use-quest-trash.use-case', () => ({
  useQuestTrash: () => ({
    quests: [],
    count: 0,
    hasNextPage: false,
    isLoading: false,
    error: null,
    loadMore: vi.fn(),
    restore: vi.fn(),
    removePermanently: vi.fn(),
  }),
}));

const renderApp = () =>
  render(
    <I18nProvider>
      <MemoryRouter>
        <ToastProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<QuestBoardPage />} />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    </I18nProvider>,
  );

beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = '';
});

describe('LanguageSwitcher', () => {
  it('renders both flags with Portuguese active by default', () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>,
    );

    const pt = screen.getByRole('button', { name: 'Português (Brasil)' });
    const en = screen.getByRole('button', { name: 'English (US)' });
    expect(pt).toHaveAttribute('aria-pressed', 'true');
    expect(en).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('lang-pt-BR').querySelector('svg')).not.toBeNull();
    expect(screen.getByTestId('lang-en-US').querySelector('svg')).not.toBeNull();
    expect(document.documentElement.lang).toBe('pt-BR');
  });

  it('switches the whole interface to English and back, persisting the choice', async () => {
    const user = userEvent.setup();
    renderApp();

    expect(screen.getByRole('heading', { name: 'Quadro da Guilda' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Calendário' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nova missão' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'English (US)' }));

    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en-US');
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByRole('heading', { name: 'Guild Quest Board' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Calendar' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Board' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New quest' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'New Scrolls' })).toBeInTheDocument();
    expect(screen.getByText('Recruit of the Taqtile Guild · Level 1')).toBeInTheDocument();
    expect(screen.getByText('🔥 3 days')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'English (US)' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Português (Brasil)' }));

    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('pt-BR');
    expect(document.documentElement.lang).toBe('pt-BR');
    expect(screen.getByRole('heading', { name: 'Quadro da Guilda' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Calendário' })).toBeInTheDocument();
  });

  it('restores the stored locale and ignores invalid stored values', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en-US');
    const first = renderApp();
    expect(screen.getByRole('heading', { name: 'Guild Quest Board' })).toBeInTheDocument();
    first.unmount();

    localStorage.setItem(LOCALE_STORAGE_KEY, 'fr-FR');
    renderApp();
    expect(screen.getByRole('heading', { name: 'Quadro da Guilda' })).toBeInTheDocument();
  });

  it('falls back to Portuguese outside the provider', () => {
    const Probe = () => <span>{useI18n().t.shell.board}</span>;
    render(<Probe />);

    expect(screen.getByText('Quadro')).toBeInTheDocument();
  });
});

describe('translations', () => {
  it('has the same shape in both languages (every pt-BR key exists in en-US)', () => {
    const shape = (value: unknown): unknown =>
      typeof value === 'function'
        ? 'fn'
        : Array.isArray(value)
          ? value.length
          : value && typeof value === 'object'
            ? Object.fromEntries(Object.entries(value).map(([key, child]) => [key, shape(child)]))
            : typeof value;

    expect(shape(TRANSLATIONS['en-US'])).toEqual(shape(TRANSLATIONS['pt-BR']));
  });

  it('translates the parameterized strings', () => {
    expect(TRANSLATIONS['pt-BR'].hud.streak(1)).toBe('🔥 1 dia');
    expect(TRANSLATIONS['en-US'].hud.streak(1)).toBe('🔥 1 day');
    expect(TRANSLATIONS['en-US'].hud.levelTitle(5)).toBe('Legend');
    expect(TRANSLATIONS['en-US'].board.age('3 days')).toBe('Opened 3 days ago');
  });
});
