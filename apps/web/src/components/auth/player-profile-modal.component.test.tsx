import type { Player } from '@domain/model/player.model';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PlayerProfileModal } from './player-profile-modal.component';

const PLAYER: Player = {
  id: 'p_1',
  email: 'hero@guilda.dev',
  displayName: 'Aldric',
  avatarIcon: 'shield',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('PlayerProfileModal', () => {
  it('validates required display name and saves updated profile', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSave = vi.fn().mockResolvedValue({ ...PLAYER, displayName: 'Aldric II', avatarIcon: 'flame' });

    render(<PlayerProfileModal player={PLAYER} opened onClose={onClose} onSave={onSave} />);

    const nameInput = screen.getByLabelText('Nome do herói');
    await user.clear(nameInput);
    await user.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect(screen.getByText('Informe o nome do herói.')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    await user.type(nameInput, 'Aldric II');
    await user.click(screen.getByRole('button', { name: 'Chama' }));
    await user.click(screen.getByRole('button', { name: 'Salvar perfil' }));

    expect(onSave).toHaveBeenCalledWith({ displayName: 'Aldric II', avatarIcon: 'flame' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
