import { FaIcon } from '@atomic/atm.fa-icon';
import { useI18n } from '@core/i18n/i18n.context';
import type { Quest, QuestStatus } from '@domain/model/quest.model';
import { RiArrowLeftLine, RiArrowRightLine, RiDeleteBinLine, RiEditLine, RiFileCopyLine } from 'react-icons/ri';
import { style } from './quest-card.component.style';
import { formatQuestAge, formatQuestDueDate, isQuestOverdue } from './quest-presentation';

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
  const { t, locale } = useI18n();
  const advanceLabel = t.board.advance[columnStatus];
  const isOverdue = isQuestOverdue(quest);
  const classes = style({ columnStatus, difficulty: quest.difficulty, overdue: isOverdue });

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
              aria-label={t.board.card.open(quest.title)}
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
              aria-label={t.board.card.focus(quest.title)}>
              🍅
            </button>
          )}
          {onMoveBackward && (
            <button
              type="button"
              onClick={() => onMoveBackward(quest)}
              className={classes.actionButton()}
              aria-label={t.board.card.moveBackward(quest.title)}>
              <RiArrowLeftLine className={classes.actionIcon()} />
            </button>
          )}
          {onMoveForward && (
            <button
              type="button"
              onClick={() => onMoveForward(quest)}
              className={classes.actionButton()}
              aria-label={t.board.card.moveForward(quest.title)}>
              <RiArrowRightLine className={classes.actionIcon()} />
            </button>
          )}
          {onDuplicate && (
            <button
              type="button"
              onClick={() => onDuplicate(quest)}
              className={classes.actionButton()}
              aria-label={t.board.card.duplicate(quest.title)}>
              <RiFileCopyLine className={classes.actionIcon()} />
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(quest)}
              className={classes.actionButton()}
              aria-label={t.board.card.edit(quest.title)}>
              <RiEditLine className={classes.actionIcon()} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(quest)}
              className={classes.deleteButton()}
              aria-label={t.board.card.remove(quest.title)}>
              <RiDeleteBinLine className={classes.actionIcon()} />
            </button>
          )}
        </div>
      </div>
      <p className={classes.description()}>{quest.description}</p>
      {(quest.stepsCount ?? 0) > 0 && (
        <div className="qb-mini-progress">
          <span>{t.board.card.steps(quest.completedStepsCount ?? 0, quest.stepsCount ?? 0)}</span>
          <progress
            className="qb-progress"
            value={quest.completedStepsCount ?? 0}
            max={quest.stepsCount}
            aria-label={t.board.card.stepsProgress(quest.title)}
          />
        </div>
      )}
      <div className={classes.tags()}>
        <span className={classes.difficulty()}>{t.board.difficulty[quest.difficulty]}</span>
        {isOverdue && <span className={classes.overdueBadge()}>{t.board.overdue}</span>}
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
          {quest.dueDate && <span className={classes.meta()}>{formatQuestDueDate(quest.dueDate, locale)}</span>}
          <span className={classes.meta()}>{formatQuestAge(quest.createdAt, locale)}</span>
        </div>
      </div>
      {advanceLabel ? (
        <button type="button" onClick={() => onAdvance(quest)} className={classes.advanceButton()}>
          {advanceLabel}
        </button>
      ) : (
        <div className={classes.completed()}>
          <FaIcon.Check className={classes.completedIcon()} />
          {t.board.completed}
        </div>
      )}
    </article>
  );
}
