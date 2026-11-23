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
  onOpen?: (quest: Quest) => void;
  onFocus?: (quest: Quest) => void;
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
    onOpen,
    onFocus,
    draggable = true,
  } = props;
  const advanceLabel = ADVANCE_LABEL[columnStatus];
  const isOverdue = isQuestOverdue(quest);
  const classes = style({ columnStatus, overdue: isOverdue });

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <article
      draggable={draggable}
      onDragStart={e => {
        e.dataTransfer.setData('text/plain', quest.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className={classes.card()}>
      <div className={classes.header()}>
        <h3 className={classes.title()}>
          {onOpen ? (
            <button
              type="button"
              className="qb-card-title-button"
              aria-label={`Abrir detalhes da missão ${quest.title}`}
              onClick={() => onOpen(quest)}>
              {quest.title}
            </button>
          ) : (
            quest.title
          )}
        </h3>
        <div className={classes.actions()}>
          {onFocus && columnStatus !== 'resolved' && (
            <button
              type="button"
              onClick={() => onFocus(quest)}
              className={classes.actionButton()}
              aria-label={`Focar na missão ${quest.title}`}>
              🍅
            </button>
          )}
          {onMoveBackward && (
            <button
              type="button"
              onClick={() => onMoveBackward(quest)}
              className={classes.actionButton()}
              aria-label={`Mover missão ${quest.title} para coluna anterior`}>
              <RiArrowLeftLine className={classes.actionIcon()} />
            </button>
          )}
          {onMoveForward && (
            <button
              type="button"
              onClick={() => onMoveForward(quest)}
              className={classes.actionButton()}
              aria-label={`Mover missão ${quest.title} para próxima coluna`}>
              <RiArrowRightLine className={classes.actionIcon()} />
            </button>
          )}
          {onDuplicate && (
            <button
              type="button"
              onClick={() => onDuplicate(quest)}
              className={classes.actionButton()}
              aria-label={`Duplicar missão ${quest.title}`}>
              <RiFileCopyLine className={classes.actionIcon()} />
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(quest)}
              className={classes.actionButton()}
              aria-label={`Editar missão ${quest.title}`}>
              <RiEditLine className={classes.actionIcon()} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(quest)}
              className={classes.deleteButton()}
              aria-label={`Excluir missão ${quest.title}`}>
              <RiDeleteBinLine className={classes.actionIcon()} />
            </button>
          )}
        </div>
      </div>
      <p className={classes.description()}>{quest.description}</p>
      {(quest.stepsCount ?? 0) > 0 && (
        <div className="qb-mini-progress">
          <span>
            {quest.completedStepsCount ?? 0}/{quest.stepsCount} etapas
          </span>
          <progress
            className="qb-progress"
            value={quest.completedStepsCount ?? 0}
            max={quest.stepsCount}
            aria-label={`Progresso das etapas de ${quest.title}`}
          />
        </div>
      )}
      <div className={classes.tags()}>
        <span className={classes.difficulty()}>{QUEST_DIFFICULTY_LABEL[quest.difficulty]}</span>
        {isOverdue && <span className={classes.overdueBadge()}>⚠️ Atrasada</span>}
        {quest.tags &&
          quest.tags.length > 0 &&
          quest.tags.map(tag => (
            <span key={tag} className={classes.tagBadge()}>
              #{tag}
            </span>
          ))}
      </div>
      <div className={classes.footer()}>
        <span className={classes.meta()}>
          <FaIcon.StarFull className={classes.xpIcon()} />
          {quest.xpReward} XP
        </span>
        <div className={classes.dates()}>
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
