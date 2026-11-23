import { Button } from '@atomic/atm.button';
import { Body, H2 } from '@atomic/atm.typography';
import { Modal } from '@atomic/obj.modal';
import { useI18n } from '@core/i18n/i18n.context';
import { style } from './quest-modal.component.style';

interface LevelUpModalProps {
  opened: boolean;
  onClose: () => void;
  level: number;
}

export const LevelUpModal = ({ opened, onClose, level }: LevelUpModalProps) => {
  const { t } = useI18n();
  const title = t.hud.levelTitle(level);
  const classes = style();

  return (
    <Modal opened={opened} onClose={onClose} title={t.levelUp.title} small>
      <div className={classes.levelUpContent()}>
        <span aria-label={t.levelUp.trophy} className={classes.levelUpTrophy()}>
          ⚔️
        </span>
        <H2 className={classes.levelUpHeading()}>{t.levelUp.heading(level)}</H2>
        <span className={classes.levelUpBadge()}>{t.levelUp.badge(title)}</span>
        <Body className={classes.levelUpBody()}>
          {t.levelUp.body} <strong>{title}</strong> {t.levelUp.bodyEnd}
        </Body>
        <Button onClick={onClose} className={classes.levelUpButton()}>
          {t.levelUp.continue}
        </Button>
      </div>
    </Modal>
  );
};
