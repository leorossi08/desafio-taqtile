import { Modal } from '@atomic/obj.modal';
import { BOARD_SHORTCUTS } from '@components/quests/use-board-shortcuts';

interface ShortcutsHelpModalProps {
  opened: boolean;
  onClose: () => void;
}

export const ShortcutsHelpModal = ({ opened, onClose }: ShortcutsHelpModalProps) => (
  <Modal opened={opened} onClose={onClose} title="Atalhos de teclado" small>
    <dl className="qb-shortcuts">
      {BOARD_SHORTCUTS.map(shortcut => (
        <div key={shortcut.keys} style={{ display: 'contents' }}>
          <dt>
            <kbd className="qb-kbd">{shortcut.keys}</kbd>
          </dt>
          <dd>{shortcut.description}</dd>
        </div>
      ))}
    </dl>
  </Modal>
);
