import { ToastViewport } from '@components/common/toast-viewport.component';
import { ApiError } from '@core/http/http-client';
import { useOptionalPomodoro } from '@core/pomodoro/pomodoro.context';
import { ToastProvider } from '@core/toast/toast.context';
import type { Achievement, Quest } from '@domain/model/quest.model';
import { usePlayerProgress } from '@domain/player/use-player-progress.use-case';
import { copyStepsToQuest, loadStepTitles } from '@domain/quests/duplicate-quest-steps';
import { useCreateQuest } from '@domain/quests/use-create-quest.use-case';
import { useDeleteQuest } from '@domain/quests/use-delete-quest.use-case';
import { type BoardColumns, useQuestBoardColumns } from '@domain/quests/use-quest-board-columns.use-case';
import { useQuestDetail } from '@domain/quests/use-quest-detail.use-case';
import { useRestoreQuest } from '@domain/quests/use-restore-quest.use-case';
import { useUpdateQuest } from '@domain/quests/use-update-quest.use-case';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import QuestBoardPage from './quest-board.page';

vi.mock('@domain/quests/use-quest-board-columns.use-case', () => ({
  useQuestBoardColumns: vi.fn(),
  COLUMN_PAGE_SIZE: 20,
}));

vi.mock('@domain/player/use-player-progress.use-case', () => ({
  usePlayerProgress: vi.fn(),
}));

vi.mock('@domain/quests/use-quest-detail.use-case', () => ({
  useQuestDetail: vi.fn(() => ({
    quest: null,
    events: [],
    isLoading: false,
    error: null,
    addStep: vi.fn(),
    toggleStep: vi.fn(),
    removeStep: vi.fn(),
    updateDueDate: vi.fn(),
  })),
}));

vi.mock('@domain/quests/duplicate-quest-steps', () => ({
  loadStepTitles: vi.fn(),
  copyStepsToQuest: vi.fn(),
}));

vi.mock('@core/pomodoro/pomodoro.context', () => ({ useOptionalPomodoro: vi.fn(() => null) }));

vi.mock('@domain/quests/use-restore-quest.use-case', () => ({
  useRestoreQuest: vi.fn(),
}));

vi.mock('@domain/quests/use-quest-trash.use-case', () => ({
  useQuestTrash: vi.fn(() => ({
    quests: [],
    count: 0,
    hasNextPage: false,
    isLoading: false,
    error: null,
    loadMore: vi.fn(),
    restore: vi.fn(),
    removePermanently: vi.fn(),
  })),
}));

vi.mock('@domain/quests/use-create-quest.use-case', () => ({
  useCreateQuest: vi.fn(),
}));

vi.mock('@domain/quests/use-update-quest.use-case', () => ({
  useUpdateQuest: vi.fn(),
}));

vi.mock('@domain/quests/use-delete-quest.use-case', () => ({
  useDeleteQuest: vi.fn(),
}));

const useQuestBoardColumnsMock = vi.mocked(useQuestBoardColumns);
const usePlayerProgressMock = vi.mocked(usePlayerProgress);
const useRestoreQuestMock = vi.mocked(useRestoreQuest);
const useCreateQuestMock = vi.mocked(useCreateQuest);
const useUpdateQuestMock = vi.mocked(useUpdateQuest);
const useDeleteQuestMock = vi.mocked(useDeleteQuest);

const OPEN_QUEST: Quest = {
  id: 'q_1',
  title: 'Enfrentar o dragão',
  description: 'Derrote a besta',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const refetch = vi.fn();
const refetchProgress = vi.fn();
const loadMore = vi.fn();
const restoreQuest = vi.fn();

const columnsOf = (quests: Quest[], counts: Partial<Record<Quest['status'], number>> = {}): BoardColumns => {
  const column = (status: Quest['status']) => {
    const own = quests.filter(quest => quest.status === status);
    return { quests: own, count: counts[status] ?? own.length, hasNextPage: false, isLoadingMore: false };
  };
  return { open: column('open'), in_progress: column('in_progress'), resolved: column('resolved') };
};

const mockBoard = (
  quests: Quest[],
  overrides: Partial<ReturnType<typeof useQuestBoardColumns>> & {
    counts?: Partial<Record<Quest['status'], number>>;
  } = {},
) => {
  const { counts, ...rest } = overrides;
  useQuestBoardColumnsMock.mockReturnValue({
    columns: columnsOf(quests, counts),
    isLoading: false,
    error: null,
    refetch,
    loadMore,
    ...rest,
  });
};

const progressOf = (totalXp: number) => ({
  totalXp,
  level: Math.floor(totalXp / 100) + 1,
  currentLevelXp: totalXp % 100,
  progressPercent: totalXp % 100,
  countsByStatus: { open: 0, inProgress: 0, resolved: 0 },
  overdueCount: 0,
  currentStreakDays: 0,
  longestStreakDays: 0,
  achievements: [] as Achievement[],
});

const renderBoard = (initialUrl = '/') =>
  render(
    <MemoryRouter initialEntries={[initialUrl]}>
      <ToastProvider>
        <QuestBoardPage />
        <ToastViewport />
      </ToastProvider>
    </MemoryRouter>,
  );
const createQuest = vi.fn();
const updateQuest = vi.fn();
const deleteQuest = vi.fn();

beforeEach(() => {
  refetch.mockReset();
  refetchProgress.mockReset();
  loadMore.mockReset();
  restoreQuest.mockReset();
  createQuest.mockReset();
  updateQuest.mockReset();
  deleteQuest.mockReset();
  mockBoard([OPEN_QUEST]);
  usePlayerProgressMock.mockReturnValue({ progress: progressOf(0), error: null, refetch: refetchProgress });
  useRestoreQuestMock.mockReturnValue({ restoreQuest, isLoading: false, error: null });
  useCreateQuestMock.mockReturnValue({ createQuest, isLoading: false, error: null });
  useUpdateQuestMock.mockReturnValue({ updateQuest, isLoading: false, error: null });
  useDeleteQuestMock.mockReturnValue({ deleteQuest, isLoading: false, error: null });
});

describe('QuestBoardPage', () => {
  it('shows the loading state with skeletons while quests are being fetched', () => {
    mockBoard([], { isLoading: true });

    renderBoard();

    expect(screen.queryByText(OPEN_QUEST.title)).not.toBeInTheDocument();
    expect(screen.getAllByRole('status', { name: 'Carregando missão' }).length).toBeGreaterThan(0);
  });

  it('shows rich empty states when columns have no quests', () => {
    mockBoard([]);

    renderBoard();

    expect(screen.getByText('Nenhum pergaminho novo')).toBeInTheDocument();
    expect(screen.getByText('Nenhum herói na estrada')).toBeInTheDocument();
    expect(screen.getByText('Nenhuma lenda concluída')).toBeInTheDocument();
  });

  it('keeps the board on screen while refetching', () => {
    mockBoard([OPEN_QUEST], { isLoading: true });

    renderBoard();

    expect(screen.getByText(OPEN_QUEST.title)).toBeInTheDocument();
  });

  it('shows the error state and retries on demand', async () => {
    const user = userEvent.setup();
    mockBoard([], { error: new ApiError('Falha ao carregar as missões') });

    renderBoard();

    expect(screen.getByRole('alert')).toHaveTextContent('Falha ao carregar as missões');

    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('lists each quest under its status column', () => {
    renderBoard();

    expect(screen.getByText(OPEN_QUEST.title)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pergaminhos Novos' })).toBeInTheDocument();
  });

  it('moves a quest to the next column when advanced and persists via updateQuest', async () => {
    const user = userEvent.setup();
    updateQuest.mockResolvedValue({ ...OPEN_QUEST, status: 'in_progress' });
    // The server reflects the move once the board is refetched.
    refetch.mockImplementation(async () => mockBoard([{ ...OPEN_QUEST, status: 'in_progress' }]));
    renderBoard();

    await user.click(screen.getByRole('button', { name: 'Aceitar missão' }));

    expect(updateQuest).toHaveBeenCalledWith('q_1', { status: 'in_progress' });
    expect(await screen.findByRole('button', { name: 'Selar a vitória' })).toBeInTheDocument();
  });

  it('opens edit modal and updates quest on save', async () => {
    const user = userEvent.setup();
    updateQuest.mockResolvedValue({ ...OPEN_QUEST, title: 'Título editado' });
    renderBoard();

    await user.click(screen.getByRole('button', { name: `Editar missão ${OPEN_QUEST.title}` }));
    expect(screen.getByRole('heading', { name: 'Editar missão' })).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Título da missão'));
    await user.type(screen.getByLabelText('Título da missão'), 'Título editado');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(updateQuest).toHaveBeenCalledWith('q_1', {
      title: 'Título editado',
      description: OPEN_QUEST.description,
      difficulty: OPEN_QUEST.difficulty,
      tags: [],
    });
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('opens delete confirmation modal and deletes quest on confirm', async () => {
    const user = userEvent.setup();
    deleteQuest.mockResolvedValue(true);
    renderBoard();

    await user.click(screen.getByRole('button', { name: `Excluir missão ${OPEN_QUEST.title}` }));
    expect(screen.getByRole('heading', { name: 'Excluir missão' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(deleteQuest).toHaveBeenCalledWith('q_1');
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('filters quests when typing in search input', async () => {
    const user = userEvent.setup();
    renderBoard();

    const searchInput = screen.getByLabelText('Buscar missões por título');
    await user.type(searchInput, 'dragão');

    expect(searchInput).toHaveValue('dragão');
  });

  it('moves quest to target column via drag and drop', async () => {
    updateQuest.mockResolvedValue({ ...OPEN_QUEST, status: 'resolved' });
    renderBoard();

    const column = screen.getByLabelText('Lendas Concluídas');
    const dataTransfer = {
      data: { 'text/plain': 'q_1' } as Record<string, string>,
      setData: vi.fn(),
      getData: (key: string) => dataTransfer.data[key],
      effectAllowed: 'move',
      dropEffect: 'move',
    };

    fireEvent.dragOver(column, { dataTransfer });
    fireEvent.drop(column, { dataTransfer });

    expect(updateQuest).toHaveBeenCalledWith('q_1', { status: 'resolved' });
  });

  it('rolls back position and shows error when moving quest fails', async () => {
    updateQuest.mockResolvedValue(null);
    renderBoard();

    const column = screen.getByLabelText('Lendas Concluídas');
    const dataTransfer = {
      data: { 'text/plain': 'q_1' } as Record<string, string>,
      setData: vi.fn(),
      getData: (key: string) => dataTransfer.data[key],
      effectAllowed: 'move',
      dropEffect: 'move',
    };

    fireEvent.dragOver(column, { dataTransfer });
    await act(async () => {
      fireEvent.drop(column, { dataTransfer });
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('Falha ao mover a missão. A posição foi revertida.');
  });

  it('creates a quest and refetches the board on success', async () => {
    const user = userEvent.setup();
    createQuest.mockResolvedValue({ ...OPEN_QUEST, id: 'q_2', title: 'Nova missão criada' });

    renderBoard();

    await user.click(screen.getByRole('button', { name: 'Nova missão' }));
    await user.type(screen.getByLabelText('Título da missão'), 'Nova missão criada');
    await user.type(screen.getByLabelText('Descrição'), 'Descrição da missão');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(createQuest).toHaveBeenCalledWith({
      title: 'Nova missão criada',
      description: 'Descrição da missão',
      difficulty: 'normal',
    });
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('sends the selected difficulties to the server as a multi-select filter', async () => {
    const user = userEvent.setup();
    renderBoard();

    await user.click(screen.getByRole('button', { name: 'Fácil' }));
    expect(useQuestBoardColumnsMock).toHaveBeenLastCalledWith(expect.objectContaining({ difficulties: ['easy'] }));

    await user.click(screen.getByRole('button', { name: 'Difícil' }));
    expect(useQuestBoardColumnsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ difficulties: ['easy', 'high'] }),
    );

    await user.click(screen.getByRole('button', { name: 'Fácil' }));
    expect(useQuestBoardColumnsMock).toHaveBeenLastCalledWith(expect.objectContaining({ difficulties: ['high'] }));
  });
  it('sends the unified sort option (XP and due date) to the server', async () => {
    const user = userEvent.setup();
    renderBoard();

    const sortSelect = screen.getByLabelText('Ordenar missões');
    await user.selectOptions(sortSelect, 'xp_desc');
    expect(useQuestBoardColumnsMock).toHaveBeenLastCalledWith(expect.objectContaining({ sortBy: 'xp_desc' }));

    await user.selectOptions(sortSelect, 'due_asc');
    expect(useQuestBoardColumnsMock).toHaveBeenLastCalledWith(expect.objectContaining({ sortBy: 'due_asc' }));
  });

  it('sends the due filter to the server', async () => {
    const user = userEvent.setup();
    renderBoard();

    await user.selectOptions(screen.getByLabelText('Filtrar por prazo'), 'overdue');

    expect(useQuestBoardColumnsMock).toHaveBeenLastCalledWith(expect.objectContaining({ dueFilter: 'overdue' }));
    expect(screen.getByRole('option', { name: 'Vence em 7 dias' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Sem prazo' })).toBeInTheDocument();
  });
  it('triggers the level up celebration modal when a quest resolution increases level', async () => {
    const user = userEvent.setup();
    const inProgressQuest: Quest = {
      ...OPEN_QUEST,
      id: 'q_ip',
      title: 'Quase lá',
      status: 'in_progress',
      xpReward: 100,
    };
    updateQuest.mockResolvedValue({ ...inProgressQuest, status: 'resolved' });
    mockBoard([inProgressQuest]);

    renderBoard();

    // Advancing quest from in_progress to resolved adds an optimistic 100 XP -> Level 2
    await user.click(screen.getByRole('button', { name: 'Selar a vitória' }));

    expect(await screen.findByText('Nível 2 Alcançado!')).toBeInTheDocument();
    expect(screen.getByText('Título: Aventureiro')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continuar Jornada' }));
    expect(screen.queryByText('Nível 2 Alcançado!')).not.toBeInTheDocument();
  });

  it('feeds the HUD from the server progress and refetches progress after a move', async () => {
    const user = userEvent.setup();
    usePlayerProgressMock.mockReturnValue({ progress: progressOf(50), error: null, refetch: refetchProgress });
    updateQuest.mockResolvedValue({ ...OPEN_QUEST, status: 'in_progress' });
    renderBoard();

    expect(screen.getByText('50 / 100 XP')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Aceitar missão' }));

    expect(refetchProgress).toHaveBeenCalled();
  });

  it('shows the real server count in the badge and loads more per column', async () => {
    const user = userEvent.setup();
    const base = columnsOf([OPEN_QUEST]);
    mockBoard([OPEN_QUEST], {
      columns: { ...base, open: { quests: [OPEN_QUEST], count: 57, hasNextPage: true, isLoadingMore: false } },
    });

    renderBoard();

    expect(screen.getByLabelText('Pergaminhos Novos')).toHaveTextContent('57');
    await user.click(screen.getByRole('button', { name: 'Carregar mais' }));
    expect(loadMore).toHaveBeenCalledWith('open');
  });

  it('shows an undo toast after deleting a quest and restores it on "Desfazer"', async () => {
    const user = userEvent.setup();
    deleteQuest.mockResolvedValue(true);
    restoreQuest.mockResolvedValue(true);
    renderBoard();

    await user.click(screen.getByRole('button', { name: `Excluir missão ${OPEN_QUEST.title}` }));
    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(await screen.findByText(/foi enviada ao cemitério/)).toBeInTheDocument();
    refetch.mockClear();

    await user.click(screen.getByRole('button', { name: 'Desfazer' }));

    expect(restoreQuest).toHaveBeenCalledWith('q_1');
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
  });

  it('opens the trash drawer from the header', async () => {
    const user = userEvent.setup();
    renderBoard();

    await user.click(screen.getByRole('button', { name: 'Cemitério' }));

    expect(screen.getByRole('heading', { name: 'Cemitério de Missões' })).toBeInTheDocument();
  });
  it('opens create quest modal pre-filled with cloned data when duplicating', async () => {
    const user = userEvent.setup();
    createQuest.mockResolvedValue({ ...OPEN_QUEST, id: 'q_copy', title: 'Enfrentar o dragão (Cópia)' });

    renderBoard();

    await user.click(screen.getByRole('button', { name: `Duplicar missão ${OPEN_QUEST.title}` }));

    expect(screen.getByLabelText('Título da missão')).toHaveValue('Enfrentar o dragão (Cópia)');
    expect(screen.getByLabelText('Descrição')).toHaveValue(OPEN_QUEST.description);
    expect(screen.getByLabelText('Dificuldade')).toHaveValue(OPEN_QUEST.difficulty);

    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(createQuest).toHaveBeenCalledWith({
      title: 'Enfrentar o dragão (Cópia)',
      description: OPEN_QUEST.description,
      difficulty: OPEN_QUEST.difficulty,
    });
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('duplicates tags and due date as well', async () => {
    const user = userEvent.setup();
    createQuest.mockResolvedValue({ ...OPEN_QUEST, id: 'q_copy' });
    mockBoard([{ ...OPEN_QUEST, tags: ['frontend', 'ui'], dueDate: '2030-05-20T23:59:59.000Z' }]);

    renderBoard();

    await user.click(screen.getByRole('button', { name: `Duplicar missão ${OPEN_QUEST.title}` }));
    expect(screen.getByLabelText(/Tags/)).toHaveValue('frontend, ui');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(createQuest).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Enfrentar o dragão (Cópia)',
        tags: ['frontend', 'ui'],
        dueDate: '2030-05-20T23:59:59.000Z',
      }),
    );
  });
  it('allows moving cards across columns with keyboard movement buttons and announces to ARIA live region', async () => {
    const user = userEvent.setup();
    updateQuest.mockResolvedValue({
      ...OPEN_QUEST,
      status: 'in_progress',
    });

    renderBoard();

    // In 'open' column, move backward is not present, only move forward
    expect(
      screen.queryByRole('button', { name: `Mover missão ${OPEN_QUEST.title} para coluna anterior` }),
    ).not.toBeInTheDocument();

    const forwardBtn = screen.getByRole('button', {
      name: `Mover missão ${OPEN_QUEST.title} para próxima coluna`,
    });
    await user.click(forwardBtn);

    expect(updateQuest).toHaveBeenCalledWith('q_1', { status: 'in_progress' });
    expect(await screen.findByText(`Missão "${OPEN_QUEST.title}" movida para Em Jornada.`)).toBeInTheDocument();
  });

  it('highlights overdue cards with an alert badge', () => {
    const overdueQuest: Quest = {
      ...OPEN_QUEST,
      id: 'q_overdue',
      title: 'Missão Atrasada',
      dueDate: new Date(Date.now() - 1000000).toISOString(),
    };
    mockBoard([overdueQuest]);

    renderBoard();

    expect(screen.getByText('⚠️ Atrasada')).toBeInTheDocument();
  });

  it('filters quests by tag on the server when a tag is selected', async () => {
    const user = userEvent.setup();
    mockBoard([
      { ...OPEN_QUEST, id: 'q_front', title: 'Frontend Quest', tags: ['frontend', 'ui'] },
      { ...OPEN_QUEST, id: 'q_back', title: 'Backend Quest', tags: ['backend'] },
    ]);

    renderBoard();

    await user.selectOptions(screen.getByLabelText('Filtrar por tag'), 'frontend');

    expect(useQuestBoardColumnsMock).toHaveBeenLastCalledWith(expect.objectContaining({ tag: 'frontend' }));
  });

  it('opens the detail drawer when a card title is clicked', async () => {
    const user = userEvent.setup();
    renderBoard();

    await user.click(screen.getByRole('button', { name: `Abrir detalhes da missão ${OPEN_QUEST.title}` }));

    expect(vi.mocked(useQuestDetail)).toHaveBeenLastCalledWith('q_1', expect.any(Function), 0);
  });

  it('copies the steps of a duplicated quest into the new one', async () => {
    const user = userEvent.setup();
    vi.mocked(loadStepTitles).mockResolvedValue(['Afiar', 'Beber']);
    vi.mocked(copyStepsToQuest).mockResolvedValue(undefined);
    createQuest.mockResolvedValue({ ...OPEN_QUEST, id: 'q_copy' });
    mockBoard([{ ...OPEN_QUEST, stepsCount: 2, completedStepsCount: 1 }]);
    renderBoard();

    await user.click(screen.getByRole('button', { name: `Duplicar missão ${OPEN_QUEST.title}` }));
    await vi.waitFor(() => expect(loadStepTitles).toHaveBeenCalledWith('q_1'));
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(copyStepsToQuest).toHaveBeenCalledWith('q_copy', ['Afiar', 'Beber']);
  });

  it('celebrates newly unlocked achievements with a toast', async () => {
    const user = userEvent.setup();
    updateQuest.mockResolvedValue({
      ...OPEN_QUEST,
      status: 'in_progress',
      newlyUnlockedAchievements: [{ code: 'first_blood', title: 'Primeira Vitória', description: 'd', unlocked: true }],
    });
    renderBoard();

    await user.click(screen.getByRole('button', { name: 'Aceitar missão' }));

    expect(await screen.findByText('🏆 Conquista desbloqueada: Primeira Vitória!')).toBeInTheDocument();
  });

  it('shows the streak badge and opens the achievements modal from the HUD', async () => {
    const user = userEvent.setup();
    usePlayerProgressMock.mockReturnValue({
      progress: {
        ...progressOf(0),
        currentStreakDays: 3,
        achievements: [
          { code: 'first_blood', title: 'Primeira Vitória', description: 'Conclua 1 missão.', unlocked: true },
          { code: 'streak_7', title: 'Lenda Incansável', description: 'Sete dias.', unlocked: false },
        ],
      },
      error: null,
      refetch: refetchProgress,
    });
    renderBoard();

    expect(screen.getByText('🔥 3 dias')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Conquistas 1\/2/ }));

    expect(screen.getByText('Primeira Vitória')).toBeInTheDocument();
    expect(screen.getByText('Lenda Incansável')).toBeInTheDocument();
    expect(screen.getByText('Desbloqueada')).toBeInTheDocument();
    expect(screen.getByText('Bloqueada')).toBeInTheDocument();
  });

  it('restores filters from the URL', () => {
    renderBoard('/?q=dragao&difficulty=easy,high&tag=ui&due=overdue&sort=xp_desc');

    expect(useQuestBoardColumnsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        difficulties: ['easy', 'high'],
        tag: 'ui',
        dueFilter: 'overdue',
        sortBy: 'xp_desc',
      }),
    );
    expect(screen.getByLabelText('Buscar missões por título')).toHaveValue('dragao');
    expect(screen.getByLabelText('Filtrar por prazo')).toHaveValue('overdue');
    expect(screen.getByLabelText('Ordenar missões')).toHaveValue('xp_desc');
  });

  it('opens the trash with T and the create modal with N', async () => {
    const user = userEvent.setup();
    renderBoard();

    await user.keyboard('t');
    expect(screen.getByRole('heading', { name: 'Cemitério de Missões' })).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.keyboard('n');
    expect(screen.getByRole('heading', { name: 'Nova missão' })).toBeInTheDocument();
  });

  it('focuses the search input with /', async () => {
    const user = userEvent.setup();
    renderBoard();

    await user.keyboard('/');

    expect(screen.getByLabelText('Buscar missões por título')).toHaveFocus();
  });

  it('starts a focus cycle linked to the quest from the card "Focar" button', async () => {
    const user = userEvent.setup();
    const focusQuest = vi.fn();
    vi.mocked(useOptionalPomodoro).mockReturnValue({ focusQuest } as never);
    renderBoard();

    await user.click(screen.getByRole('button', { name: `Focar na missão ${OPEN_QUEST.title}` }));

    expect(focusQuest).toHaveBeenCalledWith({ id: 'q_1', title: OPEN_QUEST.title });
    vi.mocked(useOptionalPomodoro).mockReturnValue(null);
  });

  it('hides the "Focar" button when there is no Pomodoro provider', () => {
    renderBoard();

    expect(screen.queryByRole('button', { name: /Focar na missão/ })).not.toBeInTheDocument();
  });

  it('uses a responsive column grid (1 -> 2 -> 3) with room for the floating Pomodoro', () => {
    const { container } = renderBoard();

    const grid = container.querySelector('[data-status]')?.parentElement;
    expect(grid?.className).toContain('grid-cols-1');
    expect(grid?.className).toContain('md:grid-cols-2');
    expect(grid?.className).toContain('lg:grid-cols-3');
    expect(container.querySelectorAll('section[data-status]')).toHaveLength(3);
  });

  it('offers a mobile jump bar with the column counts that scrolls to the chosen column', async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    mockBoard([OPEN_QUEST], { counts: { open: 7 } });
    renderBoard();

    const nav = screen.getByRole('navigation', { name: 'Ir para a coluna' });
    await user.click(within(nav).getByRole('button', { name: 'Pergaminhos Novos (7)' }));

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(within(nav).getAllByRole('button')).toHaveLength(3);
  });
});
