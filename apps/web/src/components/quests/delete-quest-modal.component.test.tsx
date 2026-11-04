import type { Quest } from '@domain/model/quest.model';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DeleteQuestModal } from './delete-quest-modal.component';

const QUEST: Quest = {
  id: 'q_1',
  title: 'Enfrentar o dragão',
  description: 'Derrote a besta',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('DeleteQuestModal', () => {
  it('renders confirmation text with quest title', () => {
    render(<DeleteQuestModal quest={QUEST} opened onClose={vi.fn()} onConfirm={vi.fn()} isLoading={false} />);

    expect(screen.getByText(/Tem certeza de que deseja excluir a missão/)).toBeInTheDocument();
    expect(screen.getByText(/"Enfrentar o dragão"/)).toBeInTheDocument();
  });

  it('calls onConfirm with quest id when confirmed', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(true);
    render(<DeleteQuestModal quest={QUEST} opened onClose={vi.fn()} onConfirm={onConfirm} isLoading={false} />);

    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(onConfirm).toHaveBeenCalledWith('q_1');
  });

  it('calls onClose when cancel is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<DeleteQuestModal quest={QUEST} opened onClose={onClose} onConfirm={vi.fn()} isLoading={false} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onClose).toHaveBeenCalled();
  });
});
