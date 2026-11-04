import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LevelUpModal } from './level-up-modal.component';

describe('LevelUpModal', () => {
  it('renders level, RPG title, and congratulatory message', () => {
    render(<LevelUpModal opened={true} onClose={vi.fn()} level={3} />);

    expect(screen.getByText('Nível 3 Alcançado!')).toBeInTheDocument();
    expect(screen.getByText('Título: Guerreiro')).toBeInTheDocument();
    expect(screen.getByText(/da Guilda Taqtile/)).toBeInTheDocument();
  });

  it('calls onClose when clicking Continue button', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<LevelUpModal opened={true} onClose={onClose} level={2} />);

    await user.click(screen.getByRole('button', { name: 'Continuar Jornada' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
