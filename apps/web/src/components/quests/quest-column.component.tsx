import { useI18n } from '@core/i18n/i18n.context';
import type { Quest, QuestStatus } from '@domain/model/quest.model';
import { type DragEvent, useState } from 'react';
import { QuestCardSkeleton } from './quest-card-skeleton.component';
import { QuestCard } from './quest-card.component';
import { style } from './quest-column.component.style';

const COLUMN_ICONS: Record<QuestStatus, string> = { open: '📜', in_progress: '⚔️', resolved: '🏆' };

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
  const { t } = useI18n();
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
          <div aria-label={t.board.columnEmpty(title)} className={classes.emptyState()}>
            <span className={classes.emptyIcon()}>{COLUMN_ICONS[status]}</span>
            <h3 className={classes.emptyTitle()}>{t.board.empty[status].title}</h3>
            <p className={classes.emptySubtitle()}>{t.board.empty[status].subtitle}</p>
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
            {isLoadingMore ? t.common.loading : t.common.loadMore}
          </button>
        )}
      </div>
    </section>
  );
};
