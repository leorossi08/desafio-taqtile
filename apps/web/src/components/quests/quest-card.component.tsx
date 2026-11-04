import { FaIcon } from '@atomic/atm.fa-icon';
import type { Quest, QuestStatus } from '@domain/model/quest.model';
import { RiArrowLeftLine, RiArrowRightLine, RiDeleteBinLine, RiEditLine, RiFileCopyLine } from 'react-icons/ri';
import { style } from './quest-card.component.style';
import {
  ADVANCE_LABEL,
  QUEST_DIFFICULTY_LABEL,
  formatQuestAge,
  formatQuestDueDate,
  isQuestOverdue,
} from './quest-presentation';

interface QuestCardProps {
  quest: Quest;
  columnStatus: QuestStatus;
  onAdvance: (quest: Quest) => void;
  onEdit?: (quest: Quest) => void;
  onDelete?: (quest: Quest) => void;
  onDuplicate?: (quest: Quest) => void;
  onMoveBackward?: (quest: Quest) => void;
  onMoveForward?: (quest: Quest) => void;
  draggable?: boolean;
}

export function QuestCard(props: QuestCardProps) {
  const {
    quest,
    columnStatus,
    onAdvance,
    onEdit,
    onDelete,
    onDuplicate,
    onMoveBackward,
    onMoveForward,
    draggable = true,
  } = props;
  const advanceLabel = ADVANCE_LABEL[columnStatus];
  const classes = style({ columnStatus });
  const isOverdue = isQuestOverdue(quest);

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <article
      draggable={draggable}
      onDragStart={e => {
        e.dataTransfer.setData('text/plain', quest.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className={`${classes.card()} ${
        isOverdue ? 'border-feedback-danger/60 ring-1 ring-feedback-danger/30' : ''
      } cursor-grab active:cursor-grabbing`}>
      <div className="flex items-start justify-between gap-xs">
        <h3 className={classes.title()}>{quest.title}</h3>
        <div className="flex items-center gap-xs">
          {onMoveBackward && (
            <button
              type="button"
              onClick={() => onMoveBackward(quest)}
              className="text-neutral dark:text-slate-300 hover:text-primary dark:hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded transition-colors cursor-pointer p-1"
              aria-label={`Mover missão ${quest.title} para coluna anterior`}>
              <RiArrowLeftLine className="w-4 h-4" />
            </button>
          )}
          {onMoveForward && (
            <button
              type="button"
              onClick={() => onMoveForward(quest)}
              className="text-neutral dark:text-slate-300 hover:text-primary dark:hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded transition-colors cursor-pointer p-1"
              aria-label={`Mover missão ${quest.title} para próxima coluna`}>
              <RiArrowRightLine className="w-4 h-4" />
            </button>
          )}
          {onDuplicate && (
            <button
              type="button"
              onClick={() => onDuplicate(quest)}
              className="text-neutral dark:text-slate-300 hover:text-primary dark:hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded transition-colors cursor-pointer p-1"
              aria-label={`Duplicar missão ${quest.title}`}>
              <RiFileCopyLine className="w-4 h-4" />
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(quest)}
              className="text-neutral dark:text-slate-300 hover:text-primary dark:hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded transition-colors cursor-pointer p-1"
              aria-label={`Editar missão ${quest.title}`}>
              <RiEditLine className="w-4 h-4" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(quest)}
              className="text-neutral dark:text-slate-300 hover:text-feedback-danger dark:hover:text-feedback-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-feedback-danger rounded transition-colors cursor-pointer p-1"
              aria-label={`Excluir missão ${quest.title}`}>
              <RiDeleteBinLine className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      <p className={classes.description()}>{quest.description}</p>
      <div className={classes.tags()}>
        <span className={classes.difficulty()}>{QUEST_DIFFICULTY_LABEL[quest.difficulty]}</span>
        {isOverdue && (
          <span className="rounded-full bg-feedback-danger/10 border border-feedback-danger text-feedback-danger px-[8px] py-[1px] text-xs font-bold flex items-center gap-1">
            ⚠️ Atrasada
          </span>
        )}
        {quest.tags &&
          quest.tags.length > 0 &&
          quest.tags.map(tag => (
            <span
              key={tag}
              className="rounded-full bg-neutral-xsoft border border-background-strong text-tinta-2 px-[8px] py-[1px] text-xs font-semibold">
              #{tag}
            </span>
          ))}
      </div>
      <div className={classes.footer()}>
        <span className={classes.meta()}>
          <FaIcon.StarFull className={classes.xpIcon()} />
          {quest.xpReward} XP
        </span>
        <div className="flex flex-col items-end gap-[2px]">
          {quest.dueDate && <span className={classes.meta()}>{formatQuestDueDate(quest.dueDate)}</span>}
          <span className={classes.meta()}>{formatQuestAge(quest.createdAt)}</span>
        </div>
      </div>
      {advanceLabel ? (
        <button type="button" onClick={() => onAdvance(quest)} className={classes.advanceButton()}>
          {advanceLabel}
        </button>
      ) : (
        <div className={classes.completed()}>
          <FaIcon.Check className={classes.completedIcon()} />
          Cantada pelos bardos
        </div>
      )}
    </article>
  );
}
