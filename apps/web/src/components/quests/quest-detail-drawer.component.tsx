import { SafeMarkdown } from '@components/common/safe-markdown.component';
import { useI18n } from '@core/i18n/i18n.context';
import type { Achievement } from '@domain/model/quest.model';
import { useQuestDetail } from '@domain/quests/use-quest-detail.use-case';
import * as Dialog from '@radix-ui/react-dialog';
import { format } from 'date-fns';
import { type FormEvent, useEffect, useState } from 'react';
import { QuestDateInput } from './quest-date-input.component';
import {
  describeQuestEvent,
  brDateToIsoEndOfDay,
  formatQuestDueDate,
  isValidTime,
  isoToBrDate,
  isoToBrTime,
} from './quest-presentation';
import { QuestTimeInput } from './quest-time-input.component';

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

export const QuestDetailDrawer = ({ questId, refreshKey = 0, onFocus, onClose, onChanged }: QuestDetailDrawerProps) => {
  const { t, locale, dateFnsLocale } = useI18n();
  const formatDateTime = (iso: string) => format(new Date(iso), t.detail.dateTimeFormat, { locale: dateFnsLocale });
  const { quest, events, isLoading, error, addStep, toggleStep, removeStep, updateDueDate } = useQuestDetail(
    questId,
    onChanged,
    refreshKey,
  );
  const [newStep, setNewStep] = useState('');
  const [autoComplete, setAutoComplete] = useState(true);
  const [dueDateText, setDueDateText] = useState('');
  const [dueTimeText, setDueTimeText] = useState('');
  const [dueError, setDueError] = useState<string | null>(null);

  // Keep the quick-edit fields in sync with the quest (opening another quest, realtime refresh, saves).
  const savedDueDate = quest?.dueDate ?? null;
  useEffect(() => {
    setDueDateText(isoToBrDate(savedDueDate));
    setDueTimeText(isoToBrTime(savedDueDate));
    setDueError(null);
  }, [savedDueDate, quest?.id]);

  const handleSaveDue = async (event: FormEvent) => {
    event.preventDefault();
    const date = dueDateText.trim();
    const time = dueTimeText.trim();
    if (!date && !time) {
      return;
    }
    if (!date || brDateToIsoEndOfDay(date) === null) {
      setDueError(t.quest.dueDateInvalid);
      return;
    }
    if (time && !isValidTime(time)) {
      setDueError(t.quest.dueTimeInvalid);
      return;
    }
    setDueError(null);
    await updateDueDate(brDateToIsoEndOfDay(date, time));
  };

  const handleClearDue = async () => {
    setDueError(null);
    if (await updateDueDate(null)) {
      setDueDateText('');
      setDueTimeText('');
    }
  };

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
              <Dialog.Title className="qb-drawer__title">{quest?.title ?? t.detail.title}</Dialog.Title>
              {quest && (
                <div className="qb-detail__chips">
                  <span className="qb-chip">{t.board.columns[quest.status].title}</span>
                  <span className="qb-chip">{t.board.difficulty[quest.difficulty]}</span>
                  <span className="qb-chip">{quest.xpReward} XP</span>
                  {onFocus && quest.status !== 'resolved' && (
                    <button
                      type="button"
                      className="qb-btn"
                      onClick={() => onFocus({ id: quest.id, title: quest.title })}>
                      {t.detail.focus}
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
            <Dialog.Close className="qb-drawer__close" aria-label={t.detail.close}>
              ×
            </Dialog.Close>
          </div>

          <div className="qb-drawer__body">
            {error && (
              <p role="alert" className="qb-drawer__error">
                {error.message}
              </p>
            )}
            {isLoading && !quest && <p className="qb-drawer__empty">{t.detail.loading}</p>}

            {quest && (
              <>
                <section>
                  <h3 className="qb-detail__section-title">{t.detail.description}</h3>
                  <SafeMarkdown source={quest.description} />
                  <dl className="qb-detail__dates">
                    <div>{t.detail.createdAt(formatDateTime(quest.createdAt))}</div>
                    {quest.dueDate && <div>{formatQuestDueDate(quest.dueDate, locale)}</div>}
                  </dl>
                  <form className="qb-detail__due" onSubmit={e => void handleSaveDue(e)} noValidate>
                    <div className="qb-detail__due-fields">
                      <div className="qb-detail__due-field">
                        <QuestDateInput
                          id="detail-due-date"
                          ariaLabel={t.detail.dueDateAria}
                          value={dueDateText}
                          onChange={setDueDateText}
                          invalid={Boolean(dueError)}
                        />
                      </div>
                      <div className="qb-detail__due-field qb-detail__due-field--time">
                        <QuestTimeInput
                          id="detail-due-time"
                          ariaLabel={t.detail.dueTimeAria}
                          value={dueTimeText}
                          onChange={setDueTimeText}
                          invalid={Boolean(dueError)}
                        />
                      </div>
                    </div>
                    {dueError && (
                      <p role="alert" className="qb-drawer__error">
                        {dueError}
                      </p>
                    )}
                    <div className="qb-detail__due-actions">
                      <button type="submit" className="qb-btn">
                        {t.detail.saveDue}
                      </button>
                      {quest.dueDate && (
                        <button type="button" className="qb-btn qb-btn--danger" onClick={() => void handleClearDue()}>
                          {t.detail.clearDue}
                        </button>
                      )}
                    </div>
                  </form>
                </section>

                <section aria-labelledby="qb-steps-title">
                  <h3 id="qb-steps-title" className="qb-detail__section-title">
                    {t.detail.steps}
                  </h3>
                  {total > 0 && (
                    <div className="qb-mini-progress">
                      <span>{t.detail.stepsCount(done, total)}</span>
                      <progress
                        className="qb-progress"
                        value={done}
                        max={total}
                        aria-label={t.detail.stepsProgressAria}
                      />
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
                          aria-label={t.detail.removeStep(step.title)}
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
                      placeholder={t.detail.newStepPlaceholder}
                      aria-label={t.detail.newStepAria}
                      onChange={e => setNewStep(e.target.value)}
                    />
                    <button type="submit" className="qb-btn">
                      {t.detail.addStep}
                    </button>
                  </form>
                  <label className="qb-steps__auto">
                    <input type="checkbox" checked={autoComplete} onChange={e => setAutoComplete(e.target.checked)} />
                    {t.detail.autoComplete}
                  </label>
                </section>

                <section aria-labelledby="qb-history-title">
                  <h3 id="qb-history-title" className="qb-detail__section-title">
                    {t.detail.history}
                  </h3>
                  <ol className="qb-timeline">
                    {events.map(event => (
                      <li key={event.id} className="qb-timeline__item">
                        {describeQuestEvent(event, locale)}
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
