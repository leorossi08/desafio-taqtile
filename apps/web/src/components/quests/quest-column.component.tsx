import type { Quest, QuestStatus } from '@domain/model/quest.model';
import { type DragEvent, useState } from 'react';
import { QuestCard } from './quest-card.component';

interface QuestColumnProps {
  status: QuestStatus;
  title: string;
  subtitle: string;
  quests: Quest[];
  onAdvance: (quest: Quest) => void;
  onEdit?: (quest: Quest) => void;
  onDelete?: (quest: Quest) => void;
  onDuplicate?: (quest: Quest) => void;
  onDropQuest?: (questId: string, targetStatus: QuestStatus) => void;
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
  onDropQuest,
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

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-status={status}
      aria-label={title}
      className={`border-background-strong flex flex-col rounded-[6px] border transition-all ${
        isDragOver ? 'ring-2 ring-primary ring-offset-2' : ''
      }`}
      style={{ background: 'var(--pergaminho-coluna)' }}>
      <div className="border-background-strong flex items-center justify-between gap-sm border-b px-[16px] pt-[14px] pb-[12px]">
        <div>
          <h2 className="font-secondary text-neutral-strong m-0 text-[16px] font-bold tracking-[0.04em]">{title}</h2>
          <span className="text-[14px] italic" style={{ color: 'var(--tinta-3)' }}>
            {subtitle}
          </span>
        </div>
        <span
          className="font-secondary flex h-[28px] min-w-[28px] items-center justify-center rounded-full px-sm text-[13px] font-bold"
          style={{ background: 'var(--color-neutral-strong)', color: 'var(--color-primary-soft)' }}>
          {quests.length}
        </span>
      </div>

      <div className="flex flex-col gap-[12px] p-[12px]">
        {quests.length === 0 && (
          <div
            className="border-background-strong rounded-[4px] border border-dashed p-[24px_12px] text-center text-[16px] italic"
            style={{ color: 'var(--tinta-3)' }}>
            Nenhum pergaminho aqui.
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
          />
        ))}
      </div>
    </section>
  );
};
