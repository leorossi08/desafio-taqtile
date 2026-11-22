import { Button } from '@atomic/atm.button';
import { Body, H2 } from '@atomic/atm.typography';
import { Modal } from '@atomic/obj.modal';
import { style } from './quest-modal.component.style';
import { getLevelTitle } from './quest-presentation';

interface LevelUpModalProps {
  opened: boolean;
  onClose: () => void;
  level: number;
}

export const LevelUpModal = ({ opened, onClose, level }: LevelUpModalProps) => {
  const title = getLevelTitle(level);
  const classes = style();

  return (
    <Modal opened={opened} onClose={onClose} title="Subiu de Nível!" small>
      <div className={classes.levelUpContent()}>
        <span aria-label="Troféu de nível" className={classes.levelUpTrophy()}>
          ⚔️
        </span>
        <H2 className={classes.levelUpHeading()}>Nível {level} Alcançado!</H2>
        <span className={classes.levelUpBadge()}>Título: {title}</span>
        <Body className={classes.levelUpBody()}>
          Suas façanhas foram ouvidas por toda a taverna. Você agora ostenta o título de <strong>{title}</strong> da
          Guilda Taqtile!
        </Body>
        <Button onClick={onClose} className={classes.levelUpButton()}>
          Continuar Jornada
        </Button>
      </div>
    </Modal>
  );
};
