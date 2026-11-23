import { PlayerAvatarIcon } from '@components/auth/avatar-icons';
import type { Player } from '@domain/model/player.model';
import type { Quest } from '@domain/model/quest.model';
import { RiEditLine, RiLogoutBoxRLine } from 'react-icons/ri';
import { style } from './quest-player-hud.component.style';
import { calculatePlayerProgress, getLevelTitle } from './quest-presentation';

interface QuestPlayerHudProps {
  quests?: Quest[];
  player?: Player | null;
  onEditProfile?: () => void;
  onLogout?: () => void;
}

export const QuestPlayerHud = ({ quests = [], player, onEditProfile, onLogout }: QuestPlayerHudProps) => {
  const { level, currentLevelXp, progressPercent } = calculatePlayerProgress(quests);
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
    </div>
  );
};
