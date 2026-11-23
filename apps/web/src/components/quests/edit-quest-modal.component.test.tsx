import type { Quest } from '@domain/model/quest.model';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EditQuestModal } from './edit-quest-modal.component';

const QUEST: Quest = {
  id: 'q_1',
  title: 'Enfrentar o dragão',
  description: 'Derrote a besta',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('EditQuestModal', () => {
  it('pre-populates fields with the quest data', () => {
    render(<EditQuestModal quest={QUEST} opened onClose={vi.fn()} onSubmit={vi.fn()} isLoading={false} />);

    expect(screen.getByLabelText('Título da missão')).toHaveValue('Enfrentar o dragão');
    expect(screen.getByLabelText('Descrição')).toHaveValue('Derrote a besta');
    expect(screen.getByLabelText('Dificuldade')).toHaveValue('normal');
  });

  it('validates required fields on submit attempt', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<EditQuestModal quest={QUEST} opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.clear(screen.getByLabelText('Título da missão'));
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Informe o título da missão.')).toBeInTheDocument();
  });

  it('submits updated values successfully', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<EditQuestModal quest={QUEST} opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.clear(screen.getByLabelText('Título da missão'));
    await user.type(screen.getByLabelText('Título da missão'), 'Novo título');
    await user.selectOptions(screen.getByLabelText('Dificuldade'), 'high');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).toHaveBeenCalledWith('q_1', {
      title: 'Novo título',
      description: 'Derrote a besta',
      difficulty: 'high',
      tags: [],
    });
  });

  it('submits updated dueDate in dd/mm/yyyy format', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<EditQuestModal quest={QUEST} opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    const dateInput = screen.getByLabelText('Prazo');
    await user.type(dateInput, '20112026');
    expect(dateInput).toHaveValue('20/11/2026');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).toHaveBeenCalledWith('q_1', {
      title: 'Enfrentar o dragão',
      description: 'Derrote a besta',
      difficulty: 'normal',
      tags: [],
      dueDate: '2026-11-20T23:59:59.000Z',
    });
  });

  it('blocks submission and shows validation error for invalid dueDate', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<EditQuestModal quest={QUEST} opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Prazo'), '31/02/2026');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Prazo')).toHaveFocus();
    expect(screen.getByText('Informe uma data válida no formato dd/mm/aaaa.')).toBeInTheDocument();
  });

  it('submits updated tags', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <EditQuestModal
        quest={{ ...QUEST, tags: ['old-tag'] }}
        opened
        onClose={vi.fn()}
        onSubmit={onSubmit}
        isLoading={false}
      />,
    );

    const tagsInput = screen.getByLabelText('Tags (separadas por vírgula)');
    expect(tagsInput).toHaveValue('old-tag');

    await user.clear(tagsInput);
    await user.type(tagsInput, 'frontend, bug');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).toHaveBeenCalledWith('q_1', {
      title: 'Enfrentar o dragão',
      description: 'Derrote a besta',
      difficulty: 'normal',
      tags: ['frontend', 'bug'],
    });
  });

  it('pre-populates the time of a quest with an explicit deadline time and saves changes to it', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <EditQuestModal
        quest={{ ...QUEST, dueDate: '2026-11-20T14:30:00.000Z' }}
        opened
        onClose={vi.fn()}
        onSubmit={onSubmit}
        isLoading={false}
      />,
    );

    expect(screen.getByLabelText('Prazo')).toHaveValue('20/11/2026');
    const time = screen.getByLabelText('Horário do prazo');
    expect(time).toHaveValue('14:30');

    await user.clear(time);
    await user.type(time, '0800');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).toHaveBeenCalledWith('q_1', expect.objectContaining({ dueDate: '2026-11-20T08:00:00.000Z' }));
  });

  it('leaves the time empty for date-only deadlines and keeps the end of day', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <EditQuestModal
        quest={{ ...QUEST, dueDate: '2026-11-20T23:59:59.000Z' }}
        opened
        onClose={vi.fn()}
        onSubmit={onSubmit}
        isLoading={false}
      />,
    );

    expect(screen.getByLabelText('Horário do prazo')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).toHaveBeenCalledWith('q_1', expect.objectContaining({ dueDate: '2026-11-20T23:59:59.000Z' }));
  });

  it('rejects an invalid time (25:99) without submitting', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <EditQuestModal
        quest={{ ...QUEST, dueDate: '2026-11-20T23:59:59.000Z' }}
        opened
        onClose={vi.fn()}
        onSubmit={onSubmit}
        isLoading={false}
      />,
    );

    await user.type(screen.getByLabelText('Horário do prazo'), '2599');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Horário do prazo')).toHaveFocus();
    expect(screen.getByText('Informe um horário válido no formato hh:mm.')).toBeInTheDocument();
  });
});
