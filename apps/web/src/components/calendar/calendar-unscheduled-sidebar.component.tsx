import type { Quest } from '@domain/model/quest.model';
import { type DragEvent, useState } from 'react';

interface CalendarUnscheduledSidebarProps {
  quests: Quest[];
  onDropQuest: (questId: string) => void;
  onOpenQuest: (quest: Quest) => void;
}

/** Lists quests without a due date (draggable onto a day) and is itself a dropzone that clears a due date. */
export const CalendarUnscheduledSidebar = ({ quests, onDropQuest, onOpenQuest }: CalendarUnscheduledSidebarProps) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    const questId = event.dataTransfer.getData('text/plain');
    if (questId) {
      onDropQuest(questId);
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <aside
      aria-label="Sem prazo"
      className={`qb-calendar__sidebar ${isDragOver ? 'qb-calendar__sidebar--drag-over' : ''}`}
      onDragOver={event => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setIsDragOver(true);
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          setIsDragOver(false);
        }
      }}
      onDrop={handleDrop}>
      <h2 className="qb-calendar__sidebar-title">Sem prazo</h2>
      <p className="qb-calendar__sidebar-hint">
        Arraste uma missão para um dia (ou de volta para cá para remover o prazo).
      </p>
      <ul className="qb-calendar__quests">
        {quests.length === 0 && <li className="qb-calendar__empty">Nenhuma missão sem prazo.</li>}
        {quests.map(quest => (
          <li key={quest.id}>
            <button
              type="button"
              draggable
              className={`qb-calendar__chip qb-calendar__chip--${quest.status}`}
              title={quest.title}
              onDragStart={event => {
                event.dataTransfer.setData('text/plain', quest.id);
                event.dataTransfer.effectAllowed = 'move';
              }}
              onClick={() => onOpenQuest(quest)}>
              {quest.title}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
};
