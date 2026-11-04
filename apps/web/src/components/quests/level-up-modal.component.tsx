import { Button } from '@atomic/atm.button';
import { Body, H2 } from '@atomic/atm.typography';
import { Modal } from '@atomic/obj.modal';
import { getLevelTitle } from './quest-presentation';

interface LevelUpModalProps {
  opened: boolean;
  onClose: () => void;
  level: number;
}

export const LevelUpModal = ({ opened, onClose, level }: LevelUpModalProps) => {
  const title = getLevelTitle(level);

  return (
    <Modal opened={opened} onClose={onClose} title="Subiu de Nível!" small>
      <div className="flex flex-col items-center justify-center p-md text-center">
        <span
          aria-label="Troféu de nível"
          className="mb-md flex h-20 w-20 items-center justify-center rounded-full bg-primary/20 text-4xl animate-bounce">
          ⚔️
        </span>
        <H2 className="font-secondary text-2xl font-bold text-primary mb-xs">Nível {level} Alcançado!</H2>
        <span className="mb-sm rounded-full bg-primary/10 px-md py-xs text-sm font-bold text-primary uppercase tracking-wider">
          Título: {title}
        </span>
        <Body className="text-sm text-tinta-2 mb-lg">
          Suas façanhas foram ouvidas por toda a taverna. Você agora ostenta o título de <strong>{title}</strong> da
          Guilda Taqtile!
        </Body>
        <Button onClick={onClose} className="w-full">
          Continuar Jornada
        </Button>
      </div>
    </Modal>
  );
};
