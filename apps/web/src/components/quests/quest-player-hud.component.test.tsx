import type { Player } from '@domain/model/player.model';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuestPlayerHud } from './quest-player-hud.component';
import { progressFromTotalXp } from './quest-presentation';

const progressOf = (totalXp: number) => progressFromTotalXp(totalXp);

describe('QuestPlayerHud', () => {
  it('displays level 1 and 0 XP when the player has no experience', () => {
    render(<QuestPlayerHud progress={progressOf(0)} />);

    expect(screen.getByText('Recruta da Guilda Taqtile · Nível 1')).toBeInTheDocument();
    expect(screen.getByText('0 / 100 XP')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('displays the XP reported by the server', () => {
    render(<QuestPlayerHud progress={progressOf(50)} />);

    expect(screen.getByText('Recruta da Guilda Taqtile · Nível 1')).toBeInTheDocument();
    expect(screen.getByText('50 / 100 XP')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
  });

  it('advances to next level when XP reaches or exceeds 100', () => {
    render(<QuestPlayerHud progress={progressOf(125)} />);

    expect(screen.getByText('Aventureiro da Guilda Taqtile · Nível 2')).toBeInTheDocument();
    expect(screen.getByText('25 / 100 XP')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
  });

  it('renders higher RPG titles dynamically according to level', () => {
    render(<QuestPlayerHud progress={progressOf(450)} />);

    expect(screen.getByText('Lenda da Guilda Taqtile · Nível 5')).toBeInTheDocument();
  });

  it('displays player displayName and triggers profile edit and logout callbacks', async () => {
    const user = userEvent.setup();
    const onEditProfile = vi.fn();
    const onLogout = vi.fn();
    const player: Player = {
      id: 'p_1',
      email: 'aldric@guilda.dev',
      displayName: 'Aldric, o Valente',
      avatarIcon: 'sword',
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    render(
      <QuestPlayerHud progress={progressOf(0)} player={player} onEditProfile={onEditProfile} onLogout={onLogout} />,
    );

    expect(screen.getByText('Aldric, o Valente')).toBeInTheDocument();
    expect(screen.getByText('Recruta da Guilda Taqtile · Nível 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }));
    expect(onEditProfile).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Sair da conta' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('shows the streak badge only when there is a streak', () => {
    const { rerender } = render(<QuestPlayerHud progress={progressOf(0)} streakDays={0} />);
    expect(screen.queryByText(/🔥/)).not.toBeInTheDocument();

    rerender(<QuestPlayerHud progress={progressOf(0)} streakDays={1} />);
    expect(screen.getByText('🔥 1 dia')).toBeInTheDocument();

    rerender(<QuestPlayerHud progress={progressOf(0)} streakDays={5} />);
    expect(screen.getByText('🔥 5 dias')).toBeInTheDocument();
  });

  it('lists unlocked and locked achievements in a modal', async () => {
    const user = userEvent.setup();
    render(
      <QuestPlayerHud
        progress={progressOf(0)}
        achievements={[
          { code: 'first_blood', title: 'Primeira Vitória', description: 'Conclua 1 missão.', unlocked: true },
          { code: 'dragon_slayer', title: 'Caçador de Dragões', description: '5 difíceis.', unlocked: false },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Conquistas 1\/2/ }));

    expect(screen.getByText('1 de 2 conquistas desbloqueadas')).toBeInTheDocument();
    expect(screen.getByText('Primeira Vitória')).toBeInTheDocument();
    expect(screen.getByText('Caçador de Dragões')).toBeInTheDocument();
  });

  it('hides the achievements button when none are provided', () => {
    render(<QuestPlayerHud progress={progressOf(0)} />);

    expect(screen.queryByRole('button', { name: /Conquistas/ })).not.toBeInTheDocument();
  });
});
