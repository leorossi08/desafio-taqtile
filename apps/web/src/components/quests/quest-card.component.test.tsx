import type { Quest } from '@domain/model/quest.model';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuestCard } from './quest-card.component';

const QUEST: Quest = {
  id: 'q_1',
  title: 'Enfrentar o dragão',
  description: 'Derrote a besta',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('QuestCard', () => {
  it('opens the detail drawer from an accessible title button', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<QuestCard quest={QUEST} columnStatus="open" onAdvance={vi.fn()} onOpen={onOpen} />);

    await user.click(screen.getByRole('button', { name: `Abrir detalhes da missão ${QUEST.title}` }));

    expect(onOpen).toHaveBeenCalledWith(QUEST);
  });

  it('renders the title as plain text when there is no open handler', () => {
    render(<QuestCard quest={QUEST} columnStatus="open" onAdvance={vi.fn()} />);

    expect(screen.queryByRole('button', { name: /Abrir detalhes/ })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: QUEST.title })).toBeInTheDocument();
  });

  it('shows a mini progress bar when the quest has steps', () => {
    render(
      <QuestCard quest={{ ...QUEST, stepsCount: 4, completedStepsCount: 2 }} columnStatus="open" onAdvance={vi.fn()} />,
    );

    expect(screen.getByText('2/4 etapas')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: `Progresso das etapas de ${QUEST.title}` });
    expect(bar).toHaveAttribute('value', '2');
    expect(bar).toHaveAttribute('max', '4');
  });

  it('hides the progress bar for quests without steps', () => {
    render(<QuestCard quest={QUEST} columnStatus="open" onAdvance={vi.fn()} />);

    expect(screen.queryByText(/etapas/)).not.toBeInTheDocument();
  });
});
