import { useI18n } from '@core/i18n/i18n.context';
import type { Quest } from '@domain/model/quest.model';
import { useQuestTrash } from '@domain/quests/use-quest-trash.use-case';
import * as Dialog from '@radix-ui/react-dialog';
import { useState } from 'react';
import { formatDistance } from './quest-presentation';

interface QuestTrashDrawerProps {
  opened: boolean;
  onClose: () => void;
  /** Called after a quest is restored so the board can refetch. */
  onRestored?: (questId: string) => void;
}

export const QuestTrashDrawer = ({ opened, onClose, onRestored }: QuestTrashDrawerProps) => {
  const { t, locale } = useI18n();
  const { quests, count, hasNextPage, isLoading, error, loadMore, restore, removePermanently } = useQuestTrash(opened);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleRestore = async (quest: Quest) => {
    setBusyId(quest.id);
    const ok = await restore(quest.id);
    setBusyId(null);
    if (ok) {
      onRestored?.(quest.id);
    }
  };

  const handleRemove = async (quest: Quest) => {
    setBusyId(quest.id);
    await removePermanently(quest.id);
    setBusyId(null);
    setConfirmingId(null);
  };

  return (
    <Dialog.Root
      open={opened}
      onOpenChange={open => {
        if (!open) {
          setConfirmingId(null);
          onClose();
        }
      }}>
      <Dialog.Portal>
        <Dialog.Overlay className="qb-drawer-overlay" />
        <Dialog.Content className="qb-drawer" aria-describedby={undefined}>
          <div className="qb-drawer__header">
            <div>
              <Dialog.Title className="qb-drawer__title">{t.trash.title}</Dialog.Title>
              <p className="qb-drawer__subtitle">{count === 0 ? t.trash.empty : t.trash.waiting(count)}</p>
            </div>
            <Dialog.Close className="qb-drawer__close" aria-label={t.trash.close}>
              ×
            </Dialog.Close>
          </div>

          <div className="qb-drawer__body">
            {error && (
              <p role="alert" className="qb-drawer__error">
                {error.message}
              </p>
            )}
            {isLoading && quests.length === 0 && <p className="qb-drawer__empty">{t.trash.searching}</p>}
            {!isLoading && !error && quests.length === 0 && <p className="qb-drawer__empty">{t.trash.emptyBody}</p>}

            {quests.map(quest => (
              <article key={quest.id} className="qb-trash-item">
                <h3 className="qb-trash-item__title">{quest.title}</h3>
                <p className="qb-trash-item__meta">
                  {t.trash.meta(
                    t.board.difficulty[quest.difficulty],
                    quest.xpReward,
                    formatDistance(quest.createdAt, locale),
                  )}
                </p>
                <div className="qb-trash-item__actions">
                  <button
                    type="button"
                    className="qb-btn"
                    disabled={busyId === quest.id}
                    aria-label={t.trash.restoreAria(quest.title)}
                    onClick={() => void handleRestore(quest)}>
                    {t.trash.restore}
                  </button>
                  {confirmingId === quest.id ? (
                    <>
                      <button
                        type="button"
                        className="qb-btn qb-btn--danger-solid"
                        disabled={busyId === quest.id}
                        aria-label={t.trash.confirmDeleteAria(quest.title)}
                        onClick={() => void handleRemove(quest)}>
                        {t.trash.confirmDelete}
                      </button>
                      <button type="button" className="qb-btn" onClick={() => setConfirmingId(null)}>
                        {t.common.cancel}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="qb-btn qb-btn--danger"
                      disabled={busyId === quest.id}
                      aria-label={t.trash.deleteForeverAria(quest.title)}
                      onClick={() => setConfirmingId(quest.id)}>
                      {t.trash.deleteForever}
                    </button>
                  )}
                </div>
              </article>
            ))}

            {hasNextPage && (
              <button type="button" className="qb-btn qb-btn--block" onClick={() => void loadMore()}>
                {t.common.loadMore}
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
