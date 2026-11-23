import { Button } from '@atomic/atm.button';
import { TextAreaInput, TextInput } from '@atomic/atm.text-input';
import { InputLabel } from '@atomic/atm.typography';
import { Col, Grid } from '@atomic/obj.grid';
import { Modal } from '@atomic/obj.modal';
import type { QuestDifficulty, QuestInput } from '@domain/model/quest.model';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { QuestDateInput } from './quest-date-input.component';
import { style } from './quest-modal.component.style';
import {
  QUEST_DIFFICULTY_LABEL,
  brDateToIsoEndOfDay,
  isValidTime,
  isoToBrDate,
  isoToBrTime,
} from './quest-presentation';
import { QuestTimeInput } from './quest-time-input.component';

const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 5000;
const TITLE_REQUIRED_MESSAGE = 'Informe o título da missão.';
const DESCRIPTION_REQUIRED_MESSAGE = 'Informe a descrição da missão.';
const DUE_DATE_INVALID_MESSAGE = 'Informe uma data válida no formato dd/mm/aaaa.';
const DUE_TIME_INVALID_MESSAGE = 'Informe um horário válido no formato hh:mm.';

interface CreateQuestModalProps {
  opened: boolean;
  onClose: () => void;
  onSubmit: (input: QuestInput) => Promise<boolean>;
  isLoading: boolean;
  errorMessage?: string | null;
  initialValues?: Partial<QuestInput> | null;
}

export function CreateQuestModal(props: CreateQuestModalProps) {
  const [title, setTitle] = useState(props.initialValues?.title ?? '');
  const [description, setDescription] = useState(props.initialValues?.description ?? '');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>(props.initialValues?.difficulty ?? 'normal');
  const [tags, setTags] = useState(props.initialValues?.tags ? props.initialValues.tags.join(', ') : '');
  const [dueDate, setDueDate] = useState(isoToBrDate(props.initialValues?.dueDate));
  const [dueTime, setDueTime] = useState(isoToBrTime(props.initialValues?.dueDate));
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const dueDateRef = useRef<HTMLInputElement>(null);
  const dueTimeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (props.opened) {
      setTitle(props.initialValues?.title ?? '');
      setDescription(props.initialValues?.description ?? '');
      setDifficulty(props.initialValues?.difficulty ?? 'normal');
      setTags(props.initialValues?.tags ? props.initialValues.tags.join(', ') : '');
      setDueDate(isoToBrDate(props.initialValues?.dueDate));
      setDueTime(isoToBrTime(props.initialValues?.dueDate));
      setSubmitAttempted(false);
    }
  }, [props.opened, props.initialValues]);

  // Errors only show after a submit attempt, so an untouched form doesn't open already flagged.
  const titleError = submitAttempted && !title.trim() ? TITLE_REQUIRED_MESSAGE : undefined;
  const descriptionError = submitAttempted && !description.trim() ? DESCRIPTION_REQUIRED_MESSAGE : undefined;
  const trimmedDueDate = dueDate.trim();
  const trimmedDueTime = dueTime.trim();
  const timeIsInvalid = trimmedDueTime.length > 0 && !isValidTime(trimmedDueTime);
  const parsedDueDate = trimmedDueDate && !timeIsInvalid ? brDateToIsoEndOfDay(trimmedDueDate, trimmedDueTime) : null;
  // A time without a (valid) date is reported on the date field, which is the one that needs fixing.
  const dateIsInvalid =
    trimmedDueDate.length > 0 ? brDateToIsoEndOfDay(trimmedDueDate) === null : trimmedDueTime.length > 0;
  const dueDateError = submitAttempted && dateIsInvalid ? DUE_DATE_INVALID_MESSAGE : undefined;
  const dueTimeError = submitAttempted && !dateIsInvalid && timeIsInvalid ? DUE_TIME_INVALID_MESSAGE : undefined;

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
    if (props.isLoading) {
      return;
    }

    const parsedTags = tags
      .split(',')
      .map(t => t.trim().toLowerCase())
      .filter(t => t.length > 0);

    const succeeded = await props.onSubmit({
      title: title.trim(),
      description: description.trim(),
      difficulty,
      ...(parsedTags.length > 0 ? { tags: parsedTags } : {}),
      ...(parsedDueDate ? { dueDate: parsedDueDate } : {}),
    });
    if (succeeded) {
      setTitle('');
      setDescription('');
      setDifficulty('normal');
      setTags('');
      setDueDate('');
      setDueTime('');
      setSubmitAttempted(false);
    }
  };

  const handleClose = () => {
    setSubmitAttempted(false);
    props.onClose();
  };

  const classes = style();

  return (
    <Modal opened={props.opened} onClose={handleClose} title="Nova missão" small>
      <form onSubmit={handleSubmit} noValidate>
        <Grid>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="quest-title">Título da missão</InputLabel>
            <TextInput
              ref={titleRef}
              id="quest-title"
              value={title}
              onChange={eventOrValue =>
                setTitle(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              maxLength={TITLE_MAX_LENGTH}
              placeholder="Enfrentar o dragão"
              required
              invalid={!!titleError}
              aria-invalid={!!titleError}
              aria-describedby={titleError ? 'quest-title-error' : undefined}
            />
            {titleError && (
              <p id="quest-title-error" className={classes.fieldError()}>
                {titleError}
              </p>
            )}
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="quest-description">Descrição</InputLabel>
            <TextAreaInput
              ref={descriptionRef}
              id="quest-description"
              value={description}
              onChange={event => setDescription(event.target.value)}
              maxLength={DESCRIPTION_MAX_LENGTH}
              rows={4}
              placeholder="Derrote a fera nas montanhas ao norte e traga prova da vitória."
              required
              invalid={!!descriptionError}
              aria-invalid={!!descriptionError}
              aria-describedby={descriptionError ? 'quest-description-error' : undefined}
            />
            {descriptionError && (
              <p id="quest-description-error" className={classes.fieldError()}>
                {descriptionError}
              </p>
            )}
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="quest-difficulty">Dificuldade</InputLabel>
            <select
              id="quest-difficulty"
              value={difficulty}
              onChange={event => setDifficulty(event.target.value as QuestDifficulty)}
              className={classes.selectField()}>
              <option value="easy">{QUEST_DIFFICULTY_LABEL.easy}</option>
              <option value="normal">{QUEST_DIFFICULTY_LABEL.normal}</option>
              <option value="high">{QUEST_DIFFICULTY_LABEL.high}</option>
            </select>
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="quest-tags">Tags (separadas por vírgula)</InputLabel>
            <TextInput
              id="quest-tags"
              value={tags}
              onChange={eventOrValue =>
                setTags(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              placeholder="ex: frontend, bug, urgente"
            />
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="quest-due-date">Prazo (opcional)</InputLabel>
            <QuestDateInput
              ref={dueDateRef}
              id="quest-due-date"
              ariaLabel="Prazo"
              value={dueDate}
              onChange={setDueDate}
              invalid={!!dueDateError}
              ariaDescribedBy={dueDateError ? 'quest-due-date-error' : undefined}
            />
            {dueDateError && (
              <p id="quest-due-date-error" className={classes.fieldError()}>
                {dueDateError}
              </p>
            )}
          </Col>
          <Col sm={12} className={classes.fieldCol()}>
            <InputLabel htmlFor="quest-due-time">Horário do prazo (opcional)</InputLabel>
            <QuestTimeInput
              ref={dueTimeRef}
              id="quest-due-time"
              ariaLabel="Horário do prazo"
              value={dueTime}
              onChange={setDueTime}
              invalid={!!dueTimeError}
              ariaDescribedBy={dueTimeError ? 'quest-due-time-error' : undefined}
            />
            {dueTimeError && (
              <p id="quest-due-time-error" className={classes.fieldError()}>
                {dueTimeError}
              </p>
            )}
          </Col>
          <Col sm={12}>
            <Button type="submit" variant="cta" expanded loading={props.isLoading}>
              Publicar missão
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
