import { Modal } from '@atomic/obj.modal';
import { BOARD_SHORTCUTS } from '@components/quests/use-board-shortcuts';
import { useI18n } from '@core/i18n/i18n.context';

interface ShortcutsHelpModalProps {
  opened: boolean;
  onClose: () => void;
}

export const ShortcutsHelpModal = ({ opened, onClose }: ShortcutsHelpModalProps) => {
  const { t } = useI18n();
  return (
    <Modal opened={opened} onClose={onClose} title={t.shortcuts.title} small>
      <dl className="qb-shortcuts">
        {BOARD_SHORTCUTS.map(shortcut => (
          <div key={shortcut.keys} style={{ display: 'contents' }}>
            <dt>
              <kbd className="qb-kbd">{shortcut.keys}</kbd>
            </dt>
            <dd>{t.shortcuts.items[shortcut.id]}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
};
