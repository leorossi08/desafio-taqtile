import { ApiError } from '@core/http/http-client';
import type { Quest } from '@domain/model/quest.model';
import { useCreateQuest } from '@domain/quests/use-create-quest.use-case';
import { useDeleteQuest } from '@domain/quests/use-delete-quest.use-case';
import { useListQuests } from '@domain/quests/use-list-quests.use-case';
import { useUpdateQuest } from '@domain/quests/use-update-quest.use-case';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import QuestBoardPage from './quest-board.page';

vi.mock('@domain/quests/use-list-quests.use-case', () => ({
  useListQuests: vi.fn(),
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

const useListQuestsMock = vi.mocked(useListQuests);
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
const createQuest = vi.fn();
const updateQuest = vi.fn();
const deleteQuest = vi.fn();

beforeEach(() => {
  refetch.mockReset();
  createQuest.mockReset();
  updateQuest.mockReset();
  deleteQuest.mockReset();
  useListQuestsMock.mockReturnValue({ quests: [OPEN_QUEST], isLoading: false, error: null, refetch });
  useCreateQuestMock.mockReturnValue({ createQuest, isLoading: false, error: null });
  useUpdateQuestMock.mockReturnValue({ updateQuest, isLoading: false, error: null });
  useDeleteQuestMock.mockReturnValue({ deleteQuest, isLoading: false, error: null });
});

describe('QuestBoardPage', () => {
  it('shows the loading state with skeletons while quests are being fetched', () => {
    useListQuestsMock.mockReturnValue({ quests: [], isLoading: true, error: null, refetch });

    render(<QuestBoardPage />);

    expect(screen.queryByText(OPEN_QUEST.title)).not.toBeInTheDocument();
    expect(screen.getAllByRole('status', { name: 'Carregando missão' }).length).toBeGreaterThan(0);
  });

  it('shows rich empty states when columns have no quests', () => {
    useListQuestsMock.mockReturnValue({ quests: [], isLoading: false, error: null, refetch });

    render(<QuestBoardPage />);

    expect(screen.getByText('Nenhum pergaminho novo')).toBeInTheDocument();
    expect(screen.getByText('Nenhum herói na estrada')).toBeInTheDocument();
    expect(screen.getByText('Nenhuma lenda concluída')).toBeInTheDocument();
  });

  it('keeps the board on screen while refetching', () => {
    useListQuestsMock.mockReturnValue({ quests: [OPEN_QUEST], isLoading: true, error: null, refetch });

    render(<QuestBoardPage />);

    expect(screen.getByText(OPEN_QUEST.title)).toBeInTheDocument();
  });

  it('shows the error state and retries on demand', async () => {
    const user = userEvent.setup();
    useListQuestsMock.mockReturnValue({
      quests: [],
      isLoading: false,
      error: new ApiError('Falha ao carregar as missões'),
      refetch,
    });

    render(<QuestBoardPage />);

    expect(screen.getByRole('alert')).toHaveTextContent('Falha ao carregar as missões');

    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('lists each quest under its status column', () => {
    render(<QuestBoardPage />);

    expect(screen.getByText(OPEN_QUEST.title)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pergaminhos Novos' })).toBeInTheDocument();
  });

  it('moves a quest to the next column when advanced and persists via updateQuest', async () => {
    const user = userEvent.setup();
    updateQuest.mockResolvedValue({ ...OPEN_QUEST, status: 'in_progress' });
    render(<QuestBoardPage />);

    await user.click(screen.getByRole('button', { name: 'Aceitar missão' }));

    expect(updateQuest).toHaveBeenCalledWith('q_1', { status: 'in_progress' });
    expect(screen.getByRole('button', { name: 'Selar a vitória' })).toBeInTheDocument();
  });

  it('opens edit modal and updates quest on save', async () => {
    const user = userEvent.setup();
    updateQuest.mockResolvedValue({ ...OPEN_QUEST, title: 'Título editado' });
    render(<QuestBoardPage />);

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
    render(<QuestBoardPage />);

    await user.click(screen.getByRole('button', { name: `Excluir missão ${OPEN_QUEST.title}` }));
    expect(screen.getByRole('heading', { name: 'Excluir missão' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(deleteQuest).toHaveBeenCalledWith('q_1');
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('filters quests when typing in search input', async () => {
    const user = userEvent.setup();
    render(<QuestBoardPage />);

    const searchInput = screen.getByLabelText('Buscar missões por título');
    await user.type(searchInput, 'dragão');

    expect(searchInput).toHaveValue('dragão');
  });

  it('moves quest to target column via drag and drop', async () => {
    updateQuest.mockResolvedValue({ ...OPEN_QUEST, status: 'resolved' });
    render(<QuestBoardPage />);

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
    render(<QuestBoardPage />);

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

    render(<QuestBoardPage />);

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

  it('filters quests by difficulty with multi-select buttons', async () => {
    const user = userEvent.setup();
    const easyQuest: Quest = {
      ...OPEN_QUEST,
      id: 'q_easy',
      title: 'Missão Fácil',
      difficulty: 'easy',
      xpReward: 10,
    };
    const highQuest: Quest = {
      ...OPEN_QUEST,
      id: 'q_high',
      title: 'Missão Difícil',
      difficulty: 'high',
      xpReward: 50,
    };
    useListQuestsMock.mockReturnValue({
      quests: [easyQuest, highQuest],
      isLoading: false,
      error: null,
      refetch,
    });

    render(<QuestBoardPage />);

    expect(screen.getByText('Missão Fácil')).toBeInTheDocument();
    expect(screen.getByText('Missão Difícil')).toBeInTheDocument();

    const easyBtn = screen.getByRole('button', { name: 'Fácil' });
    await user.click(easyBtn);

    expect(screen.getByText('Missão Fácil')).toBeInTheDocument();
    expect(screen.queryByText('Missão Difícil')).not.toBeInTheDocument();

    const hardBtn = screen.getByRole('button', { name: 'Difícil' });
    await user.click(hardBtn);

    expect(screen.getByText('Missão Fácil')).toBeInTheDocument();
    expect(screen.getByText('Missão Difícil')).toBeInTheDocument();

    // Toggle off easy
    await user.click(easyBtn);
    expect(screen.queryByText('Missão Fácil')).not.toBeInTheDocument();
    expect(screen.getByText('Missão Difícil')).toBeInTheDocument();
  });

  it('sorts quests by XP reward inside columns', async () => {
    const user = userEvent.setup();
    const easyQuest: Quest = {
      ...OPEN_QUEST,
      id: 'q_easy',
      title: 'Missão Fácil (10 XP)',
      difficulty: 'easy',
      xpReward: 10,
    };
    const highQuest: Quest = {
      ...OPEN_QUEST,
      id: 'q_high',
      title: 'Missão Difícil (50 XP)',
      difficulty: 'high',
      xpReward: 50,
    };
    useListQuestsMock.mockReturnValue({
      quests: [easyQuest, highQuest],
      isLoading: false,
      error: null,
      refetch,
    });

    render(<QuestBoardPage />);

    const sortSelect = screen.getByLabelText('Ordenar por XP');

    // Default: easyQuest appears first, highQuest second
    let cards = screen.getAllByRole('article');
    expect(cards[0]).toHaveTextContent('Missão Fácil (10 XP)');
    expect(cards[1]).toHaveTextContent('Missão Difícil (50 XP)');

    // Select "Maior XP primeiro" (desc)
    await user.selectOptions(sortSelect, 'desc');
    cards = screen.getAllByRole('article');
    expect(cards[0]).toHaveTextContent('Missão Difícil (50 XP)');
    expect(cards[1]).toHaveTextContent('Missão Fácil (10 XP)');

    // Select "Menor XP primeiro" (asc)
    await user.selectOptions(sortSelect, 'asc');
    cards = screen.getAllByRole('article');
    expect(cards[0]).toHaveTextContent('Missão Fácil (10 XP)');
    expect(cards[1]).toHaveTextContent('Missão Difícil (50 XP)');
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
    updateQuest.mockResolvedValue({
      ...inProgressQuest,
      status: 'resolved',
    });
    useListQuestsMock.mockReturnValue({
      quests: [inProgressQuest],
      isLoading: false,
      error: null,
      refetch,
    });

    render(<QuestBoardPage />);

    // Advancing quest from in_progress to resolved should yield 100 XP -> Level 2
    await user.click(screen.getByRole('button', { name: 'Selar a vitória' }));

    expect(await screen.findByText('Nível 2 Alcançado!')).toBeInTheDocument();
    expect(screen.getByText('Título: Aventureiro')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continuar Jornada' }));
    expect(screen.queryByText('Nível 2 Alcançado!')).not.toBeInTheDocument();
  });

  it('opens create quest modal pre-filled with cloned data when duplicating', async () => {
    const user = userEvent.setup();
    createQuest.mockResolvedValue({
      ...OPEN_QUEST,
      id: 'q_copy',
      title: 'Enfrentar o dragão (Cópia)',
    });

    render(<QuestBoardPage />);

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

  it('toggles dark mode when clicking the theme button', async () => {
    const user = userEvent.setup();
    render(<QuestBoardPage />);

    const themeBtn = screen.getByRole('button', { name: 'Ativar modo escuro' });
    await user.click(themeBtn);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(screen.getByRole('button', { name: 'Ativar modo claro' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ativar modo claro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('allows moving cards across columns with keyboard movement buttons and announces to ARIA live region', async () => {
    const user = userEvent.setup();
    updateQuest.mockResolvedValue({
      ...OPEN_QUEST,
      status: 'in_progress',
    });

    render(<QuestBoardPage />);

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
    useListQuestsMock.mockReturnValue({
      quests: [overdueQuest],
      isLoading: false,
      error: null,
      refetch,
    });

    render(<QuestBoardPage />);

    expect(screen.getByText('⚠️ Atrasada')).toBeInTheDocument();
  });

  it('filters quests by tag when tag is selected', async () => {
    const user = userEvent.setup();
    const taggedQuest1: Quest = {
      ...OPEN_QUEST,
      id: 'q_front',
      title: 'Frontend Quest',
      tags: ['frontend', 'ui'],
    };
    const taggedQuest2: Quest = {
      ...OPEN_QUEST,
      id: 'q_back',
      title: 'Backend Quest',
      tags: ['backend'],
    };

    useListQuestsMock.mockReturnValue({
      quests: [taggedQuest1, taggedQuest2],
      isLoading: false,
      error: null,
      refetch,
    });

    render(<QuestBoardPage />);

    expect(screen.getByText('Frontend Quest')).toBeInTheDocument();
    expect(screen.getByText('Backend Quest')).toBeInTheDocument();
    expect(screen.getAllByText(/frontend/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/backend/).length).toBeGreaterThan(0);

    const tagFilter = screen.getByLabelText('Filtrar por tag');
    await user.selectOptions(tagFilter, 'frontend');

    expect(screen.getByText('Frontend Quest')).toBeInTheDocument();
    expect(screen.queryByText('Backend Quest')).not.toBeInTheDocument();
  });
});
