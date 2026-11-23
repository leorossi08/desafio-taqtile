import { Button } from '@atomic/atm.button';
import { TextAreaInput, TextInput } from '@atomic/atm.text-input';
import { InputLabel } from '@atomic/atm.typography';
import { Col, Grid } from '@atomic/obj.grid';
import { Modal } from '@atomic/obj.modal';
import { useI18n } from '@core/i18n/i18n.context';
import type { Quest, QuestDifficulty, UpdateQuestInput } from '@domain/model/quest.model';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { QuestDateInput } from './quest-date-input.component';
import { style } from './quest-modal.component.style';
import { brDateToIsoEndOfDay, isValidTime, isoToBrDate, isoToBrTime } from './quest-presentation';
import { QuestTimeInput } from './quest-time-input.component';

const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 5000;

interface EditQuestModalProps {
  quest: Quest | null;
  opened: boolean;
  onClose: () => void;
  onSubmit: (id: string, input: UpdateQuestInput) => Promise<boolean>;
  isLoading: boolean;
  errorMessage?: string | null;
}

export function EditQuestModal(props: EditQuestModalProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>('normal');
  const [tags, setTags] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const dueDateRef = useRef<HTMLInputElement>(null);
  const dueTimeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (props.quest) {
      setTitle(props.quest.title);
      setDescription(props.quest.description);
      setDifficulty(props.quest.difficulty);
      setTags(props.quest.tags ? props.quest.tags.join(', ') : '');
      setDueDate(isoToBrDate(props.quest.dueDate));
      setDueTime(isoToBrTime(props.quest.dueDate));
      setSubmitAttempted(false);
    }
  }, [props.quest, props.opened]);

  const titleError = submitAttempted && !title.trim() ? t.quest.titleRequired : undefined;
  const descriptionError = submitAttempted && !description.trim() ? t.quest.descriptionRequired : undefined;
  const trimmedDueDate = dueDate.trim();
  const trimmedDueTime = dueTime.trim();
  const timeIsInvalid = trimmedDueTime.length > 0 && !isValidTime(trimmedDueTime);
  const parsedDueDate = trimmedDueDate && !timeIsInvalid ? brDateToIsoEndOfDay(trimmedDueDate, trimmedDueTime) : null;
  // A time without a (valid) date is reported on the date field, which is the one that needs fixing.
  const dateIsInvalid =
    trimmedDueDate.length > 0 ? brDateToIsoEndOfDay(trimmedDueDate) === null : trimmedDueTime.length > 0;
  const dueDateError = submitAttempted && dateIsInvalid ? t.quest.dueDateInvalid : undefined;
  const dueTimeError = submitAttempted && !dateIsInvalid && timeIsInvalid ? t.quest.dueTimeInvalid : undefined;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitAttempted(true);

    if (!title.trim()) {
      titleRef.current?.focus();
      return;
    }
    if (!description.trim()) {
      descriptionRef.current?.focus();
      return;
    }
    if (dateIsInvalid) {
      dueDateRef.current?.focus();
      return;
    }
    if (timeIsInvalid) {
      dueTimeRef.current?.focus();
      return;
    }
    if (props.isLoading || !props.quest) {
      return;
    }

    const parsedTags = tags
      .split(',')
      .map(t => t.trim().toLowerCase())
      .filter(t => t.length > 0);

    const payload: UpdateQuestInput = {
      title: title.trim(),
      description: description.trim(),
      difficulty,
      tags: parsedTags,
    };
    if (parsedDueDate) {
      payload.dueDate = parsedDueDate;
    } else if (props.quest.dueDate) {
      payload.dueDate = null;
    }

    const succeeded = await props.onSubmit(props.quest.id, payload);
    if (succeeded) {
      setSubmitAttempted(false);
    }
  };

  const handleClose = () => {
    setSubmitAttempted(false);
    props.onClose();
  };

  const classes = style();

  return (
    <Modal opened={props.opened} onClose={handleClose} title={t.quest.editTitle} small>
      <form onSubmit={handleSubmit} noValidate>
        <Grid>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="edit-quest-title">{t.quest.title}</InputLabel>
            <TextInput
              ref={titleRef}
              id="edit-quest-title"
              value={title}
              onChange={eventOrValue =>
                setTitle(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              maxLength={TITLE_MAX_LENGTH}
              placeholder={t.quest.titlePlaceholder}
              required
              invalid={!!titleError}
              aria-invalid={!!titleError}
              aria-describedby={titleError ? 'edit-quest-title-error' : undefined}
            />
            {titleError && (
              <p id="edit-quest-title-error" className={classes.fieldError()}>
                {titleError}
              </p>
            )}
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="edit-quest-description">{t.quest.description}</InputLabel>
            <TextAreaInput
              ref={descriptionRef}
              id="edit-quest-description"
              value={description}
              onChange={event => setDescription(event.target.value)}
              maxLength={DESCRIPTION_MAX_LENGTH}
              rows={4}
              placeholder={t.quest.descriptionPlaceholder}
              required
              invalid={!!descriptionError}
              aria-invalid={!!descriptionError}
              aria-describedby={descriptionError ? 'edit-quest-description-error' : undefined}
            />
            {descriptionError && (
              <p id="edit-quest-description-error" className={classes.fieldError()}>
                {descriptionError}
              </p>
            )}
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="edit-quest-difficulty">{t.quest.difficulty}</InputLabel>
            <select
              id="edit-quest-difficulty"
              value={difficulty}
              onChange={event => setDifficulty(event.target.value as QuestDifficulty)}
              className={classes.selectField()}>
              <option value="easy">{t.board.difficulty.easy}</option>
              <option value="normal">{t.board.difficulty.normal}</option>
              <option value="high">{t.board.difficulty.high}</option>
            </select>
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="edit-quest-tags">{t.quest.tags}</InputLabel>
            <TextInput
              id="edit-quest-tags"
              value={tags}
              onChange={eventOrValue =>
                setTags(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              placeholder={t.quest.tagsPlaceholder}
            />
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="edit-quest-due-date">{t.quest.dueDate}</InputLabel>
            <QuestDateInput
              ref={dueDateRef}
              id="edit-quest-due-date"
              ariaLabel={t.quest.dueDateAria}
              value={dueDate}
              onChange={setDueDate}
              invalid={!!dueDateError}
              ariaDescribedBy={dueDateError ? 'edit-quest-due-date-error' : undefined}
            />
            {dueDateError && (
              <p id="edit-quest-due-date-error" className={classes.fieldError()}>
                {dueDateError}
              </p>
            )}
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="edit-quest-due-time">{t.quest.dueTime}</InputLabel>
            <QuestTimeInput
              ref={dueTimeRef}
              id="edit-quest-due-time"
              ariaLabel={t.quest.dueTimeAria}
              value={dueTime}
              onChange={setDueTime}
              invalid={!!dueTimeError}
              ariaDescribedBy={dueTimeError ? 'edit-quest-due-time-error' : undefined}
            />
            {dueTimeError && (
              <p id="edit-quest-due-time-error" className={classes.fieldError()}>
                {dueTimeError}
              </p>
            )}
          </Col>
          <Col sm={12}>
            <Button type="submit" variant="cta" expanded loading={props.isLoading}>
              {t.quest.saveChanges}
            </Button>
          </Col>
          {props.errorMessage && (
            <Col sm={12} className={classes.formErrorCol()}>
              <p role="alert" className={classes.formError()}>
                {props.errorMessage}
              </p>
            </Col>
          )}
        </Grid>
      </form>
    </Modal>
  );
}
