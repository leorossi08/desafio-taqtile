import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CreateQuestModal } from './create-quest-modal.component';

describe('CreateQuestModal', () => {
  it('marks both fields as required and defaults difficulty to normal', () => {
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={vi.fn()} isLoading={false} />);

    expect(screen.getByLabelText('Título da missão')).toBeRequired();
    expect(screen.getByLabelText('Descrição')).toBeRequired();
    expect(screen.getByLabelText('Dificuldade')).toHaveValue('normal');
  });

  it('explains which fields are missing instead of submitting', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    expect(screen.getByRole('button', { name: 'Publicar missão' })).toBeEnabled();
    await user.type(screen.getByLabelText('Título da missão'), '   ');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Título da missão')).toHaveFocus();
    expect(screen.getByLabelText('Título da missão')).toHaveAccessibleDescription('Informe o título da missão.');
    expect(screen.getByLabelText('Título da missão')).toBeInvalid();
    expect(screen.getByLabelText('Descrição')).toHaveAccessibleDescription('Informe a descrição da missão.');

    await user.type(screen.getByLabelText('Título da missão'), 'Enfrentar o dragão');
    expect(screen.getByLabelText('Título da missão')).not.toHaveAccessibleDescription();

    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));
    expect(screen.getByLabelText('Descrição')).toHaveFocus();
  });

  it('clears the validation messages when the modal is closed', async () => {
    const user = userEvent.setup();
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={vi.fn()} isLoading={false} />);

    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));
    expect(screen.getByText('Informe o título da missão.')).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByText('Informe o título da missão.')).not.toBeInTheDocument();
  });

  it('submits the trimmed title and description, then clears the form on success', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Título da missão'), '  Enfrentar o dragão  ');
    await user.type(screen.getByLabelText('Descrição'), '  Derrote a besta  ');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Enfrentar o dragão',
      description: 'Derrote a besta',
      difficulty: 'normal',
    });
    expect(screen.getByLabelText('Título da missão')).toHaveValue('');
    expect(screen.getByLabelText('Descrição')).toHaveValue('');
    expect(screen.getByLabelText('Dificuldade')).toHaveValue('normal');
  });

  it('submits the chosen difficulty when selected', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Título da missão'), 'Enfrentar o dragão');
    await user.type(screen.getByLabelText('Descrição'), 'Derrote a besta');
    await user.selectOptions(screen.getByLabelText('Dificuldade'), 'high');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Enfrentar o dragão',
      description: 'Derrote a besta',
      difficulty: 'high',
    });
  });

  it('keeps the form filled when the submission fails', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(false);
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Título da missão'), 'Enfrentar o dragão');
    await user.type(screen.getByLabelText('Descrição'), 'Derrote a besta');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(screen.getByLabelText('Título da missão')).toHaveValue('Enfrentar o dragão');
  });

  it('shows the error message when one is given', () => {
    render(
      <CreateQuestModal
        opened
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        isLoading={false}
        errorMessage="Falha ao publicar a missão"
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Falha ao publicar a missão');
  });

  it('pre-populates form fields when initialValues are provided', () => {
    render(
      <CreateQuestModal
        opened
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        isLoading={false}
        initialValues={{
          title: 'Enfrentar o dragão (Cópia)',
          description: 'Derrote a besta',
          difficulty: 'high',
        }}
      />,
    );

    expect(screen.getByLabelText('Título da missão')).toHaveValue('Enfrentar o dragão (Cópia)');
    expect(screen.getByLabelText('Descrição')).toHaveValue('Derrote a besta');
    expect(screen.getByLabelText('Dificuldade')).toHaveValue('high');
  });

  it('submits with dueDate when date is provided in dd/mm/yyyy format', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Título da missão'), 'Missão com prazo');
    await user.type(screen.getByLabelText('Descrição'), 'Concluir no prazo');
    const dateInput = screen.getByLabelText('Prazo');
    await user.type(dateInput, '31122026');
    expect(dateInput).toHaveValue('31/12/2026');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Missão com prazo',
      description: 'Concluir no prazo',
      difficulty: 'normal',
      dueDate: '2026-12-31T23:59:59.000Z',
    });
  });

  it('blocks submission and shows validation error for invalid dueDate', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Título da missão'), 'Missão inválida');
    await user.type(screen.getByLabelText('Descrição'), 'Data inexistente');
    await user.type(screen.getByLabelText('Prazo'), '31/02/2026');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Prazo')).toHaveFocus();
    expect(screen.getByText('Informe uma data válida no formato dd/mm/aaaa.')).toBeInTheDocument();
  });

  it('submits with tags when tags are provided', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Título da missão'), 'Tagged Quest');
    await user.type(screen.getByLabelText('Descrição'), 'Desc');
    await user.type(screen.getByLabelText('Tags (separadas por vírgula)'), 'frontend, urgent');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Tagged Quest',
      description: 'Desc',
      difficulty: 'normal',
      tags: ['frontend', 'urgent'],
    });
  });

  it('submits the deadline with the chosen time', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Título da missão'), 'Com horário');
    await user.type(screen.getByLabelText('Descrição'), 'Reunião');
    await user.type(screen.getByLabelText('Prazo'), '31122026');
    const time = screen.getByLabelText('Horário do prazo');
    await user.type(time, '1430');
    expect(time).toHaveValue('14:30');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ dueDate: '2026-12-31T14:30:00.000Z' }));
  });

  it('rejects an invalid time and focuses the time field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Título da missão'), 'Horário ruim');
    await user.type(screen.getByLabelText('Descrição'), 'Desc');
    await user.type(screen.getByLabelText('Prazo'), '31122026');
    await user.type(screen.getByLabelText('Horário do prazo'), '2599');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Horário do prazo')).toHaveFocus();
    expect(screen.getByText('Informe um horário válido no formato hh:mm.')).toBeInTheDocument();
  });

  it('rejects a time without a date and focuses the date field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CreateQuestModal opened onClose={vi.fn()} onSubmit={onSubmit} isLoading={false} />);

    await user.type(screen.getByLabelText('Título da missão'), 'Só hora');
    await user.type(screen.getByLabelText('Descrição'), 'Desc');
    await user.type(screen.getByLabelText('Horário do prazo'), '1000');
    await user.click(screen.getByRole('button', { name: 'Publicar missão' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Prazo')).toHaveFocus();
    expect(screen.getByText('Informe uma data válida no formato dd/mm/aaaa.')).toBeInTheDocument();
  });

  it('pre-fills date and time from the initial values (e.g. a duplicated quest)', () => {
    render(
      <CreateQuestModal
        opened
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        isLoading={false}
        initialValues={{ dueDate: '2026-11-20T14:30:00.000Z' }}
      />,
    );

    expect(screen.getByLabelText('Prazo')).toHaveValue('20/11/2026');
    expect(screen.getByLabelText('Horário do prazo')).toHaveValue('14:30');
  });
});
