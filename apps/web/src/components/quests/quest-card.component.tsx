import { FaIcon } from '@atomic/atm.fa-icon';
import type { Quest, QuestStatus } from '@domain/model/quest.model';
import { RiDeleteBinLine, RiEditLine, RiFileCopyLine } from 'react-icons/ri';
import { style } from './quest-card.component.style';
import { ADVANCE_LABEL, QUEST_DIFFICULTY_LABEL, formatQuestAge } from './quest-presentation';

interface QuestCardProps {
  quest: Quest;
  columnStatus: QuestStatus;
  onAdvance: (quest: Quest) => void;
  onEdit?: (quest: Quest) => void;
  onDelete?: (quest: Quest) => void;
  onDuplicate?: (quest: Quest) => void;
  draggable?: boolean;
}

export function QuestCard(props: QuestCardProps) {
  const { quest, columnStatus, onAdvance, onEdit, onDelete, onDuplicate, draggable = true } = props;
  const advanceLabel = ADVANCE_LABEL[columnStatus];
  const classes = style({ columnStatus });

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <article
      draggable={draggable}
      onDragStart={e => {
        e.dataTransfer.setData('text/plain', quest.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className={`${classes.card()} cursor-grab active:cursor-grabbing`}>
      <div className="flex items-start justify-between gap-xs">
        <h3 className={classes.title()}>{quest.title}</h3>
        <div className="flex items-center gap-xs">
          {onDuplicate && (
            <button
              type="button"
              onClick={() => onDuplicate(quest)}
              className="text-neutral hover:text-primary transition-colors cursor-pointer p-1"
              aria-label={`Duplicar missão ${quest.title}`}>
              <RiFileCopyLine className="w-4 h-4" />
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(quest)}
              className="text-neutral hover:text-primary transition-colors cursor-pointer p-1"
              aria-label={`Editar missão ${quest.title}`}>
              <RiEditLine className="w-4 h-4" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(quest)}
              className="text-neutral hover:text-feedback-danger transition-colors cursor-pointer p-1"
              aria-label={`Excluir missão ${quest.title}`}>
              <RiDeleteBinLine className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      <p className={classes.description()}>{quest.description}</p>
      <div className={classes.tags()}>
        <span className={classes.difficulty()}>{QUEST_DIFFICULTY_LABEL[quest.difficulty]}</span>
      </div>
      <div className={classes.footer()}>
        <span className={classes.meta()}>
          <FaIcon.StarFull className={classes.xpIcon()} />
          {quest.xpReward} XP
        </span>
        <span className={classes.meta()}>{formatQuestAge(quest.createdAt)}</span>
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
