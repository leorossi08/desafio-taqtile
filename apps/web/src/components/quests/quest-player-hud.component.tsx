import { PlayerAvatarIcon } from '@components/auth/avatar-icons';
import { useI18n } from '@core/i18n/i18n.context';
import type { Player } from '@domain/model/player.model';
import type { Achievement } from '@domain/model/quest.model';
import { useState } from 'react';
import { RiEditLine, RiLogoutBoxRLine } from 'react-icons/ri';
import { AchievementsModal } from './achievements-modal.component';
import { style } from './quest-player-hud.component.style';
import { progressFromTotalXp } from './quest-presentation';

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
  const { t } = useI18n();
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const { level, currentLevelXp, progressPercent } = progress ?? progressFromTotalXp(0);
  const title = t.hud.levelTitle(level);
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
          <div className={classes.subtitle()}>{t.hud.subtitle(title, level)}</div>
        </div>
      </div>

      <div className={classes.xpSection()}>
        <div className={classes.xpHeader()}>
          <span>{t.hud.experience}</span>
          <span className={classes.xpValue()}>{currentLevelXp} / 100 XP</span>
        </div>
        <div
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
          role="progressbar"
          aria-label={t.hud.experienceToNext}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={currentLevelXp}
          className={classes.progressTrack()}>
          <div className={classes.progressFill()} style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="qb-hud-badges">
        {streakDays > 0 && (
          <span className="qb-streak" title={t.hud.streakTitle}>
            {t.hud.streak(streakDays)}
          </span>
        )}
        {achievements.length > 0 && (
          <button type="button" onClick={() => setIsAchievementsOpen(true)} className={classes.actionButton()}>
            {t.hud.achievementsButton(achievements.filter(a => a.unlocked).length, achievements.length)}
          </button>
        )}
      </div>

      {(onEditProfile || onLogout) && (
        <div className={classes.actions()}>
          {onEditProfile && (
            <button
              type="button"
              onClick={onEditProfile}
              className={classes.actionButton()}
              aria-label={t.hud.editProfile}>
              <RiEditLine className={classes.actionIcon()} aria-hidden="true" />
              <span>{t.hud.profile}</span>
            </button>
          )}
          {onLogout && (
            <button type="button" onClick={onLogout} className={classes.actionButton()} aria-label={t.hud.logoutAria}>
              <RiLogoutBoxRLine className={classes.actionIcon()} aria-hidden="true" />
              <span>{t.hud.logout}</span>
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
