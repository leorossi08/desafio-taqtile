import { Button } from '@atomic/atm.button';
import { TextAreaInput, TextInput } from '@atomic/atm.text-input';
import { InputLabel } from '@atomic/atm.typography';
import { Col, Grid } from '@atomic/obj.grid';
import { Modal } from '@atomic/obj.modal';
import type { Quest, QuestDifficulty, UpdateQuestInput } from '@domain/model/quest.model';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { QuestDateInput } from './quest-date-input.component';
import { QUEST_DIFFICULTY_LABEL, brDateToIsoEndOfDay, isoToBrDate } from './quest-presentation';

const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 5000;
const TITLE_REQUIRED_MESSAGE = 'Informe o título da missão.';
const DESCRIPTION_REQUIRED_MESSAGE = 'Informe a descrição da missão.';
const DUE_DATE_INVALID_MESSAGE = 'Informe uma data válida no formato dd/mm/aaaa.';

interface EditQuestModalProps {
  quest: Quest | null;
  opened: boolean;
  onClose: () => void;
  onSubmit: (id: string, input: UpdateQuestInput) => Promise<boolean>;
  isLoading: boolean;
  errorMessage?: string | null;
}

export function EditQuestModal(props: EditQuestModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>('normal');
  const [tags, setTags] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const dueDateRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (props.quest) {
      setTitle(props.quest.title);
      setDescription(props.quest.description);
      setDifficulty(props.quest.difficulty);
      setTags(props.quest.tags ? props.quest.tags.join(', ') : '');
      setDueDate(isoToBrDate(props.quest.dueDate));
      setSubmitAttempted(false);
    }
  }, [props.quest, props.opened]);

  const titleError = submitAttempted && !title.trim() ? TITLE_REQUIRED_MESSAGE : undefined;
  const descriptionError = submitAttempted && !description.trim() ? DESCRIPTION_REQUIRED_MESSAGE : undefined;
  const trimmedDueDate = dueDate.trim();
  const parsedDueDate = trimmedDueDate ? brDateToIsoEndOfDay(trimmedDueDate) : null;
  const dueDateError =
    submitAttempted && trimmedDueDate.length > 0 && !parsedDueDate ? DUE_DATE_INVALID_MESSAGE : undefined;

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
    if (trimmedDueDate.length > 0 && !parsedDueDate) {
      dueDateRef.current?.focus();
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

  return (
    <Modal opened={props.opened} onClose={handleClose} title="Editar missão" small>
      <form onSubmit={handleSubmit} noValidate>
        <Grid>
          <Col sm={12} className="mb-md">
            <InputLabel htmlFor="edit-quest-title">Título da missão</InputLabel>
            <TextInput
              ref={titleRef}
              id="edit-quest-title"
              value={title}
              onChange={eventOrValue =>
                setTitle(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              maxLength={TITLE_MAX_LENGTH}
              placeholder="Enfrentar o dragão"
              required
              invalid={!!titleError}
              aria-invalid={!!titleError}
              aria-describedby={titleError ? 'edit-quest-title-error' : undefined}
            />
            {titleError && (
              <p id="edit-quest-title-error" className="text-feedback-danger mt-xs text-sm">
                {titleError}
              </p>
            )}
          </Col>
          <Col sm={12} className="mb-md">
            <InputLabel htmlFor="edit-quest-description">Descrição</InputLabel>
            <TextAreaInput
              ref={descriptionRef}
              id="edit-quest-description"
              value={description}
              onChange={event => setDescription(event.target.value)}
              maxLength={DESCRIPTION_MAX_LENGTH}
              rows={4}
              placeholder="Derrote a fera nas montanhas ao norte e traga prova da vitória."
              required
              invalid={!!descriptionError}
              aria-invalid={!!descriptionError}
              aria-describedby={descriptionError ? 'edit-quest-description-error' : undefined}
            />
            {descriptionError && (
              <p id="edit-quest-description-error" className="text-feedback-danger mt-xs text-sm">
                {descriptionError}
              </p>
            )}
          </Col>
          <Col sm={12} className="mb-md">
            <InputLabel htmlFor="edit-quest-difficulty">Dificuldade</InputLabel>
            <select
              id="edit-quest-difficulty"
              value={difficulty}
              onChange={event => setDifficulty(event.target.value as QuestDifficulty)}
              className="h-[44px] w-full rounded-[4px] border border-background-strong bg-[#f5ecd6] px-sm font-primary text-sm text-neutral-strong transition-all hover:ring-2 hover:ring-primary/50 focus:border-primary/50 focus:outline-hidden dark:border-background-strong/40 dark:bg-background">
              <option value="easy">{QUEST_DIFFICULTY_LABEL.easy}</option>
              <option value="normal">{QUEST_DIFFICULTY_LABEL.normal}</option>
              <option value="high">{QUEST_DIFFICULTY_LABEL.high}</option>
            </select>
          </Col>
          <Col sm={12} className="mb-md">
            <InputLabel htmlFor="edit-quest-tags">Tags (separadas por vírgula)</InputLabel>
            <TextInput
              id="edit-quest-tags"
              value={tags}
              onChange={eventOrValue =>
                setTags(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              placeholder="ex: frontend, bug, urgente"
            />
          </Col>
          <Col sm={12} className="mb-md">
            <InputLabel htmlFor="edit-quest-due-date">Prazo (opcional)</InputLabel>
            <QuestDateInput
              ref={dueDateRef}
              id="edit-quest-due-date"
              ariaLabel="Prazo"
              value={dueDate}
              onChange={setDueDate}
              invalid={!!dueDateError}
              ariaDescribedBy={dueDateError ? 'edit-quest-due-date-error' : undefined}
            />
            {dueDateError && (
              <p id="edit-quest-due-date-error" className="text-feedback-danger mt-xs text-sm">
                {dueDateError}
              </p>
            )}
          </Col>
          <Col sm={12}>
            <Button type="submit" variant="cta" expanded loading={props.isLoading}>
              Salvar alterações
            </Button>
          </Col>
          {props.errorMessage && (
            <Col sm={12} className="mt-sm">
              <p role="alert" className="text-feedback-danger text-sm">
                {props.errorMessage}
              </p>
            </Col>
          )}
        </Grid>
      </form>
    </Modal>
  );
}
