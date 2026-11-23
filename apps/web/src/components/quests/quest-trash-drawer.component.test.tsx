import type { Quest } from '@domain/model/quest.model';
import { useQuestTrash } from '@domain/quests/use-quest-trash.use-case';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuestTrashDrawer } from './quest-trash-drawer.component';

vi.mock('@domain/quests/use-quest-trash.use-case', () => ({ useQuestTrash: vi.fn() }));
const useQuestTrashMock = vi.mocked(useQuestTrash);

const QUEST: Quest = {
  id: 'q_1',
  title: 'Dragão esquecido',
  description: 'Desc',
  status: 'open',
  difficulty: 'high',
  xpReward: 50,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const restore = vi.fn();
const removePermanently = vi.fn();
const loadMore = vi.fn();

const mockTrash = (overrides: Partial<ReturnType<typeof useQuestTrash>> = {}) =>
  useQuestTrashMock.mockReturnValue({
    quests: [QUEST],
    count: 1,
    hasNextPage: false,
    isLoading: false,
    error: null,
    loadMore,
    restore,
    removePermanently,
    ...overrides,
  });

beforeEach(() => {
  restore.mockReset().mockResolvedValue(true);
  removePermanently.mockReset().mockResolvedValue(true);
  loadMore.mockReset();
  mockTrash();
});

describe('QuestTrashDrawer', () => {
  it('only loads the trash while opened', () => {
    render(<QuestTrashDrawer opened={false} onClose={vi.fn()} />);
    expect(useQuestTrashMock).toHaveBeenCalledWith(false);
    expect(screen.queryByText('Cemitério de Missões')).not.toBeInTheDocument();
  });

  it('lists trashed quests', () => {
    render(<QuestTrashDrawer opened onClose={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Cemitério de Missões' })).toBeInTheDocument();
    expect(screen.getByText('Dragão esquecido')).toBeInTheDocument();
  });

  it('shows an empty state', () => {
    mockTrash({ quests: [], count: 0 });
    render(<QuestTrashDrawer opened onClose={vi.fn()} />);

    expect(screen.getByText(/O cemitério está vazio/)).toBeInTheDocument();
  });

  it('restores a quest and notifies the board', async () => {
    const user = userEvent.setup();
    const onRestored = vi.fn();
    render(<QuestTrashDrawer opened onClose={vi.fn()} onRestored={onRestored} />);

    await user.click(screen.getByRole('button', { name: 'Restaurar missão Dragão esquecido' }));

    expect(restore).toHaveBeenCalledWith('q_1');
    expect(onRestored).toHaveBeenCalledWith('q_1');
  });

  it('requires a second click to delete permanently', async () => {
    const user = userEvent.setup();
    render(<QuestTrashDrawer opened onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Excluir permanentemente Dragão esquecido' }));
    expect(removePermanently).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Confirmar exclusão permanente de Dragão esquecido' }));
    expect(removePermanently).toHaveBeenCalledWith('q_1');
  });

  it('allows cancelling the permanent deletion', async () => {
    const user = userEvent.setup();
    render(<QuestTrashDrawer opened onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Excluir permanentemente Dragão esquecido' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(removePermanently).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Excluir permanentemente Dragão esquecido' })).toBeInTheDocument();
  });

  it('paginates with "Carregar mais" and surfaces errors', async () => {
    const user = userEvent.setup();
    mockTrash({ hasNextPage: true });
    const { rerender } = render(<QuestTrashDrawer opened onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Carregar mais' }));
    expect(loadMore).toHaveBeenCalledTimes(1);

    mockTrash({ error: new Error('boom') as never });
    rerender(<QuestTrashDrawer opened onClose={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('boom');
  });

  it('calls onClose when the close button is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<QuestTrashDrawer opened onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: 'Fechar cemitério' }));
    expect(onClose).toHaveBeenCalled();
  });
});
