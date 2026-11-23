import { SafeMarkdown } from '@components/common/safe-markdown.component';
import type { Achievement } from '@domain/model/quest.model';
import { useQuestDetail } from '@domain/quests/use-quest-detail.use-case';
import * as Dialog from '@radix-ui/react-dialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { type FormEvent, useState } from 'react';
import {
  QUEST_DIFFICULTY_LABEL,
  STATUS_COLUMN_TITLE,
  describeQuestEvent,
  formatQuestDueDate,
} from './quest-presentation';

interface QuestDetailDrawerProps {
  questId: string | null;
  /** Bumped by the parent (e.g. on a realtime event) to reload the quest and its timeline. */
  refreshKey?: number;
  /** Starts a Pomodoro focus cycle linked to this quest. */
  onFocus?: (quest: { id: string; title: string }) => void;
  onClose: () => void;
  /** Fired after steps change so the board (columns, HUD) can refetch. */
  onChanged?: (newlyUnlocked?: Achievement[]) => void;
}

const formatDateTime = (iso: string) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

export const QuestDetailDrawer = ({ questId, refreshKey = 0, onFocus, onClose, onChanged }: QuestDetailDrawerProps) => {
  const { quest, events, isLoading, error, addStep, toggleStep, removeStep } = useQuestDetail(
    questId,
    onChanged,
    refreshKey,
  );
  const [newStep, setNewStep] = useState('');
  const [autoComplete, setAutoComplete] = useState(true);

  const handleAddStep = async (event: FormEvent) => {
    event.preventDefault();
    const title = newStep.trim();
    if (!title) {
      return;
    }
    if (await addStep(title)) {
      setNewStep('');
    }
  };

  const total = quest?.steps.length ?? 0;
  const done = quest?.steps.filter(step => step.done).length ?? 0;

  return (
    <Dialog.Root
      open={questId !== null}
      onOpenChange={open => {
        if (!open) {
          onClose();
        }
      }}>
      <Dialog.Portal>
        <Dialog.Overlay className="qb-drawer-overlay" />
        <Dialog.Content className="qb-drawer" aria-describedby={undefined}>
          <div className="qb-drawer__header">
            <div>
              <Dialog.Title className="qb-drawer__title">{quest?.title ?? 'Detalhes da missão'}</Dialog.Title>
              {quest && (
                <div className="qb-detail__chips">
                  <span className="qb-chip">{STATUS_COLUMN_TITLE[quest.status]}</span>
                  <span className="qb-chip">{QUEST_DIFFICULTY_LABEL[quest.difficulty]}</span>
                  <span className="qb-chip">{quest.xpReward} XP</span>
                  {onFocus && quest.status !== 'resolved' && (
                    <button
                      type="button"
                      className="qb-btn"
                      onClick={() => onFocus({ id: quest.id, title: quest.title })}>
                      🍅 Focar
                    </button>
                  )}
                  {quest.tags?.map(tag => (
                    <span key={tag} className="qb-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <Dialog.Close className="qb-drawer__close" aria-label="Fechar detalhes">
              ×
            </Dialog.Close>
          </div>

          <div className="qb-drawer__body">
            {error && (
              <p role="alert" className="qb-drawer__error">
                {error.message}
              </p>
            )}
            {isLoading && !quest && <p className="qb-drawer__empty">Desenrolando o pergaminho…</p>}

            {quest && (
              <>
                <section>
                  <h3 className="qb-detail__section-title">Descrição</h3>
                  <SafeMarkdown source={quest.description} />
                  <dl className="qb-detail__dates">
                    <div>Criada em {formatDateTime(quest.createdAt)}</div>
                    {quest.dueDate && <div>{formatQuestDueDate(quest.dueDate)}</div>}
                  </dl>
                </section>

                <section aria-labelledby="qb-steps-title">
                  <h3 id="qb-steps-title" className="qb-detail__section-title">
                    Etapas da Missão
                  </h3>
                  {total > 0 && (
                    <div className="qb-mini-progress">
                      <span>
                        {done}/{total} etapas
                      </span>
                      <progress className="qb-progress" value={done} max={total} aria-label="Progresso das etapas" />
                    </div>
                  )}
                  <ul className="qb-steps">
                    {quest.steps.map(step => (
                      <li key={step.id} className="qb-steps__item">
                        <label className={`qb-steps__label ${step.done ? 'qb-steps__label--done' : ''}`}>
                          <input
                            type="checkbox"
                            checked={step.done}
                            onChange={e => void toggleStep(step.id, e.target.checked, autoComplete)}
                          />
                          {step.title}
                        </label>
                        <button
                          type="button"
                          className="qb-steps__remove"
                          aria-label={`Remover etapa ${step.title}`}
                          onClick={() => void removeStep(step.id)}>
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                  <form className="qb-steps__form" onSubmit={e => void handleAddStep(e)}>
                    <input
                      className="qb-input"
                      value={newStep}
                      maxLength={200}
                      placeholder="Nova etapa…"
                      aria-label="Título da nova etapa"
                      onChange={e => setNewStep(e.target.value)}
                    />
                    <button type="submit" className="qb-btn">
                      Adicionar etapa
                    </button>
                  </form>
                  <label className="qb-steps__auto">
                    <input type="checkbox" checked={autoComplete} onChange={e => setAutoComplete(e.target.checked)} />
                    Concluir a missão ao marcar a última etapa
                  </label>
                </section>

                <section aria-labelledby="qb-history-title">
                  <h3 id="qb-history-title" className="qb-detail__section-title">
                    Histórico da Missão
                  </h3>
                  <ol className="qb-timeline">
                    {events.map(event => (
                      <li key={event.id} className="qb-timeline__item">
                        {describeQuestEvent(event)}
                        <time className="qb-timeline__time" dateTime={event.createdAt}>
                          {formatDateTime(event.createdAt)}
                        </time>
                      </li>
                    ))}
                  </ol>
                </section>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
