import { hasExplicitDueTime, isoToBrTime } from '@components/quests/quest-presentation';
import { useI18n } from '@core/i18n/i18n.context';
import type { Quest } from '@domain/model/quest.model';
import { format } from 'date-fns';
import { type DragEvent, useState } from 'react';

interface CalendarDayCellProps {
  day: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  quests: Quest[];
  onDropQuest: (questId: string, day: Date) => void;
  onOpenQuest: (quest: Quest) => void;
  onAddQuest: (day: Date) => void;
}

export const CalendarDayCell = ({
  day,
  isCurrentMonth,
  isToday,
  quests,
  onDropQuest,
  onOpenQuest,
  onAddQuest,
}: CalendarDayCellProps) => {
  const { t, dateFnsLocale } = useI18n();
  const [isDragOver, setIsDragOver] = useState(false);
  const label = format(day, t.calendar.dayLabelFormat, { locale: dateFnsLocale });

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    const questId = event.dataTransfer.getData('text/plain');
    if (questId) {
      onDropQuest(questId, day);
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      aria-label={label}
      data-date={format(day, 'yyyy-MM-dd')}
      className={[
        'qb-calendar__day',
        isCurrentMonth ? '' : 'qb-calendar__day--outside',
        isToday ? 'qb-calendar__day--today' : '',
        isDragOver ? 'qb-calendar__day--drag-over' : '',
      ]
        .filter(Boolean)
        .join(' ')}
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
      <div className="qb-calendar__day-header">
        <span className="qb-calendar__day-number" aria-hidden="true">
          {format(day, 'd')}
        </span>
        <button
          type="button"
          className="qb-calendar__add"
          aria-label={t.calendar.addQuestOn(format(day, 'dd/MM/yyyy'))}
          onClick={() => onAddQuest(day)}>
          +
        </button>
      </div>
      <ul className="qb-calendar__quests">
        {quests.map(quest => (
          <li key={quest.id}>
            <button
              type="button"
              draggable
              className={`qb-calendar__chip qb-calendar__chip--${quest.status}`}
              title={quest.title}
              aria-label={quest.title}
              onDragStart={event => {
                event.dataTransfer.setData('text/plain', quest.id);
                event.dataTransfer.effectAllowed = 'move';
              }}
              onClick={() => onOpenQuest(quest)}>
              {hasExplicitDueTime(quest.dueDate) ? `${isoToBrTime(quest.dueDate)} · ${quest.title}` : quest.title}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
