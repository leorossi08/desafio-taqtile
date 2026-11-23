import type { Quest } from '@domain/model/quest.model';
import { useQuestTrash } from '@domain/quests/use-quest-trash.use-case';
import * as Dialog from '@radix-ui/react-dialog';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { useState } from 'react';
import { QUEST_DIFFICULTY_LABEL } from './quest-presentation';

interface QuestTrashDrawerProps {
  opened: boolean;
  onClose: () => void;
  /** Called after a quest is restored so the board can refetch. */
  onRestored?: (questId: string) => void;
}

export const QuestTrashDrawer = ({ opened, onClose, onRestored }: QuestTrashDrawerProps) => {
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
              <Dialog.Title className="qb-drawer__title">Cemitério de Missões</Dialog.Title>
              <p className="qb-drawer__subtitle">
                {count === 0 ? 'Nenhuma missão enterrada' : `${count} missão(ões) aguardando ressurreição`}
              </p>
            </div>
            <Dialog.Close className="qb-drawer__close" aria-label="Fechar cemitério">
              ×
            </Dialog.Close>
          </div>

          <div className="qb-drawer__body">
            {error && (
              <p role="alert" className="qb-drawer__error">
                {error.message}
              </p>
            )}
            {isLoading && quests.length === 0 && <p className="qb-drawer__empty">Vasculhando as covas…</p>}
            {!isLoading && !error && quests.length === 0 && (
              <p className="qb-drawer__empty">O cemitério está vazio. Nenhuma missão foi excluída.</p>
            )}

            {quests.map(quest => (
              <article key={quest.id} className="qb-trash-item">
                <h3 className="qb-trash-item__title">{quest.title}</h3>
                <p className="qb-trash-item__meta">
                  {QUEST_DIFFICULTY_LABEL[quest.difficulty]} · {quest.xpReward} XP · criada há{' '}
                  {formatDistanceToNow(new Date(quest.createdAt), { locale: ptBR })}
                </p>
                <div className="qb-trash-item__actions">
                  <button
                    type="button"
                    className="qb-btn"
                    disabled={busyId === quest.id}
                    aria-label={`Restaurar missão ${quest.title}`}
                    onClick={() => void handleRestore(quest)}>
                    Restaurar
                  </button>
                  {confirmingId === quest.id ? (
                    <>
                      <button
                        type="button"
                        className="qb-btn qb-btn--danger-solid"
                        disabled={busyId === quest.id}
                        aria-label={`Confirmar exclusão permanente de ${quest.title}`}
                        onClick={() => void handleRemove(quest)}>
                        Confirmar exclusão
                      </button>
                      <button type="button" className="qb-btn" onClick={() => setConfirmingId(null)}>
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="qb-btn qb-btn--danger"
                      disabled={busyId === quest.id}
                      aria-label={`Excluir permanentemente ${quest.title}`}
                      onClick={() => setConfirmingId(quest.id)}>
                      Excluir permanentemente
                    </button>
                  )}
                </div>
              </article>
            ))}

            {hasNextPage && (
              <button type="button" className="qb-btn qb-btn--block" onClick={() => void loadMore()}>
                Carregar mais
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
