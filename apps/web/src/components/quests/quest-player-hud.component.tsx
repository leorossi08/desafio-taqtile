import type { Quest } from '@domain/model/quest.model';
import { style } from './quest-player-hud.component.style';
import { calculatePlayerProgress, getLevelTitle } from './quest-presentation';

interface QuestPlayerHudProps {
  quests?: Quest[];
}

export const QuestPlayerHud = ({ quests = [] }: QuestPlayerHudProps) => {
  const { level, currentLevelXp, progressPercent } = calculatePlayerProgress(quests);
  const title = getLevelTitle(level);
  const classes = style();

  return (
    <div className={classes.container()}>
      <div className={classes.identity()}>
        <div className={classes.avatar()}>{title.charAt(0)}</div>
        <div>
          <div className={classes.name()}>{title}</div>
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
    </div>
  );
};
