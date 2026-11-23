import type { Quest, QuestStatus } from '@domain/model/quest.model';
import { type DragEvent, useState } from 'react';
import { QuestCardSkeleton } from './quest-card-skeleton.component';
import { QuestCard } from './quest-card.component';
import { style } from './quest-column.component.style';

const COLUMN_EMPTY_STATES: Record<QuestStatus, { icon: string; title: string; subtitle: string }> = {
  open: {
    icon: '📜',
    title: 'Nenhum pergaminho novo',
    subtitle: 'A taverna está calma. Que tal afixar uma nova missão no quadro?',
  },
  in_progress: {
    icon: '⚔️',
    title: 'Nenhum herói na estrada',
    subtitle: 'Aceite uma das missões abertas para começar sua jornada!',
  },
  resolved: {
    icon: '🏆',
    title: 'Nenhuma lenda concluída',
    subtitle: 'Cumpra suas obrigações e tenha suas glórias eternizadas!',
  },
};

interface QuestColumnProps {
  status: QuestStatus;
  title: string;
  subtitle: string;
  quests: Quest[];
  onAdvance: (quest: Quest) => void;
  onEdit?: (quest: Quest) => void;
  onDelete?: (quest: Quest) => void;
  onDuplicate?: (quest: Quest) => void;
  onMoveBackward?: (quest: Quest) => void;
  onMoveForward?: (quest: Quest) => void;
  onDropQuest?: (questId: string, targetStatus: QuestStatus) => void;
  isLoading?: boolean;
  /** Real total from the server (the column only holds the loaded pages). */
  count?: number;
  hasNextPage?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: (status: QuestStatus) => void;
  onOpenQuest?: (quest: Quest) => void;
  onFocusQuest?: (quest: Quest) => void;
}

export const QuestColumn = ({
  status,
  title,
  subtitle,
  quests,
  onAdvance,
  onEdit,
  onDelete,
  onDuplicate,
  onMoveBackward,
  onMoveForward,
  onDropQuest,
  isLoading = false,
  count,
  hasNextPage = false,
  isLoadingMore = false,
  onLoadMore,
  onOpenQuest,
  onFocusQuest,
}: QuestColumnProps) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const questId = e.dataTransfer.getData('text/plain');
    if (questId && onDropQuest) {
      onDropQuest(questId, status);
    }
  };

  const classes = style({ dragOver: isDragOver });

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-status={status}
      aria-label={title}
      className={classes.column()}>
      <div className={classes.header()}>
        <div>
          <h2 className={classes.title()}>{title}</h2>
          <span className={classes.subtitle()}>{subtitle}</span>
        </div>
        <span className={classes.countBadge()}>{count ?? quests.length}</span>
      </div>

      <div className={classes.body()}>
        {isLoading && quests.length === 0 && (
          <div className={classes.skeletonList()}>
            <QuestCardSkeleton />
            <QuestCardSkeleton />
          </div>
        )}
        {!isLoading && quests.length === 0 && (
          <div aria-label={`Coluna ${title} vazia`} className={classes.emptyState()}>
            <span className={classes.emptyIcon()}>{COLUMN_EMPTY_STATES[status].icon}</span>
            <h3 className={classes.emptyTitle()}>{COLUMN_EMPTY_STATES[status].title}</h3>
            <p className={classes.emptySubtitle()}>{COLUMN_EMPTY_STATES[status].subtitle}</p>
          </div>
        )}
        {quests.map(quest => (
          <QuestCard
            key={quest.id}
            quest={quest}
            columnStatus={status}
            onAdvance={onAdvance}
            onEdit={onEdit}
            onDelete={onDelete}
            onDuplicate={onDuplicate}
            onOpen={onOpenQuest}
            onFocus={onFocusQuest}
            onMoveBackward={status !== 'open' ? onMoveBackward : undefined}
            onMoveForward={status !== 'resolved' ? onMoveForward : undefined}
          />
        ))}
        {hasNextPage && onLoadMore && (
          <button type="button" className="qb-load-more" disabled={isLoadingMore} onClick={() => onLoadMore(status)}>
            {isLoadingMore ? 'Carregando…' : 'Carregar mais'}
          </button>
        )}
      </div>
    </section>
  );
};
