import type { Player } from '@domain/model/player.model';
import type { Quest } from '@domain/model/quest.model';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuestPlayerHud } from './quest-player-hud.component';

const RESOLVED_QUEST: Quest = {
  id: 'q_1',
  title: 'Dragão vencido',
  description: 'A besta foi derrotada',
  status: 'resolved',
  difficulty: 'high',
  xpReward: 50,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const OPEN_QUEST: Quest = {
  id: 'q_2',
  title: 'Missão em aberto',
  description: 'Ainda não concluída',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('QuestPlayerHud', () => {
  it('displays level 1 and 0 XP when no quests are resolved', () => {
    render(<QuestPlayerHud quests={[OPEN_QUEST]} />);

    expect(screen.getByText('Recruta da Guilda Taqtile · Nível 1')).toBeInTheDocument();
    expect(screen.getByText('0 / 100 XP')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('displays the sum of XP from resolved quests', () => {
    render(<QuestPlayerHud quests={[RESOLVED_QUEST, OPEN_QUEST]} />);

    expect(screen.getByText('Recruta da Guilda Taqtile · Nível 1')).toBeInTheDocument();
    expect(screen.getByText('50 / 100 XP')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
  });

  it('advances to next level when XP reaches or exceeds 100', () => {
    const secondResolved: Quest = {
      ...RESOLVED_QUEST,
      id: 'q_3',
      xpReward: 75,
    };

    render(<QuestPlayerHud quests={[RESOLVED_QUEST, secondResolved]} />);

    expect(screen.getByText('Aventureiro da Guilda Taqtile · Nível 2')).toBeInTheDocument();
    expect(screen.getByText('25 / 100 XP')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
  });

  it('renders higher RPG titles dynamically according to level', () => {
    const questsLevel5: Quest[] = Array.from({ length: 9 }, (_, i) => ({
      ...RESOLVED_QUEST,
      id: `q_resolved_${i}`,
      xpReward: 50,
    }));

    render(<QuestPlayerHud quests={questsLevel5} />);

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

    render(<QuestPlayerHud quests={[OPEN_QUEST]} player={player} onEditProfile={onEditProfile} onLogout={onLogout} />);

    expect(screen.getByText('Aldric, o Valente')).toBeInTheDocument();
    expect(screen.getByText('Recruta da Guilda Taqtile · Nível 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }));
    expect(onEditProfile).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Sair da conta' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
