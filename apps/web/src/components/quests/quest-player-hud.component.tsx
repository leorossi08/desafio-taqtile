import { PlayerAvatarIcon } from '@components/auth/avatar-icons';
import type { Player } from '@domain/model/player.model';
import type { Achievement } from '@domain/model/quest.model';
import { useState } from 'react';
import { RiEditLine, RiLogoutBoxRLine } from 'react-icons/ri';
import { AchievementsModal } from './achievements-modal.component';
import { style } from './quest-player-hud.component.style';
import { getLevelTitle, progressFromTotalXp } from './quest-presentation';

interface QuestPlayerHudProps {
  progress?: { level: number; currentLevelXp: number; progressPercent: number } | null;
  player?: Player | null;
  streakDays?: number;
  achievements?: Achievement[];
  onEditProfile?: () => void;
  onLogout?: () => void;
}

export const QuestPlayerHud = ({
  progress,
  player,
  streakDays = 0,
  achievements = [],
  onEditProfile,
  onLogout,
}: QuestPlayerHudProps) => {
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const { level, currentLevelXp, progressPercent } = progress ?? progressFromTotalXp(0);
  const title = getLevelTitle(level);
  const classes = style();

  return (
    <div className={classes.container()}>
      <div className={classes.identity()}>
        <div className={classes.avatar()}>
          {player ? <PlayerAvatarIcon icon={player.avatarIcon} className={classes.avatarIcon()} /> : title.charAt(0)}
        </div>
        <div>
          <div className={classes.nameRow()}>
            <div className={classes.name()}>{player ? player.displayName : title}</div>
          </div>
          <div className={classes.subtitle()}>
            {title} da Guilda Taqtile · Nível {level}
          </div>
        </div>
      </div>

      <div className={classes.xpSection()}>
        <div className={classes.xpHeader()}>
          <span>Experiência</span>
          <span className={classes.xpValue()}>{currentLevelXp} / 100 XP</span>
        </div>
        <div
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
          role="progressbar"
          aria-label="Experiência até o próximo nível"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={currentLevelXp}
          className={classes.progressTrack()}>
          <div className={classes.progressFill()} style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="qb-hud-badges">
        {streakDays > 0 && (
          <span className="qb-streak" title="Dias seguidos concluindo missões">
            🔥 {streakDays} {streakDays === 1 ? 'dia' : 'dias'}
          </span>
        )}
        {achievements.length > 0 && (
          <button type="button" onClick={() => setIsAchievementsOpen(true)} className={classes.actionButton()}>
            🏆 Conquistas {achievements.filter(a => a.unlocked).length}/{achievements.length}
          </button>
        )}
      </div>

      {(onEditProfile || onLogout) && (
        <div className={classes.actions()}>
          {onEditProfile && (
            <button type="button" onClick={onEditProfile} className={classes.actionButton()} aria-label="Editar perfil">
              <RiEditLine className={classes.actionIcon()} aria-hidden="true" />
              <span>Perfil</span>
            </button>
          )}
          {onLogout && (
            <button type="button" onClick={onLogout} className={classes.actionButton()} aria-label="Sair da conta">
              <RiLogoutBoxRLine className={classes.actionIcon()} aria-hidden="true" />
              <span>Sair</span>
            </button>
          )}
        </div>
      )}

      <AchievementsModal
        opened={isAchievementsOpen}
        onClose={() => setIsAchievementsOpen(false)}
        achievements={achievements}
      />
    </div>
  );
};
