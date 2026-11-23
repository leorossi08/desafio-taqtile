import { CreateQuestModal } from '@components/quests/create-quest-modal.component';
import { QuestDetailDrawer } from '@components/quests/quest-detail-drawer.component';
import { isoToBrTime } from '@components/quests/quest-presentation';
import { useBoardShortcuts } from '@components/quests/use-board-shortcuts';
import { useOptionalPomodoro } from '@core/pomodoro/pomodoro.context';
import { useRealtimeRefresh } from '@core/realtime/realtime.context';
import { useToast } from '@core/toast/toast.context';
import { useCalendarQuests } from '@domain/calendar/use-calendar-quests.use-case';
import type { Quest, QuestInput } from '@domain/model/quest.model';
import { useCreateQuest } from '@domain/quests/use-create-quest.use-case';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { useCallback, useMemo, useState } from 'react';
import { CalendarDayCell } from './calendar-day-cell.component';
import { CalendarUnscheduledSidebar } from './calendar-unscheduled-sidebar.component';

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const WEEK_OPTIONS = { weekStartsOn: 0 } as const;

const dayKey = (day: Date) => format(day, 'yyyy-MM-dd');
/** Due dates are stored as end of day UTC, matching how the rest of the app formats them. */
const dueDateForDay = (day: Date, time = '') =>
  time ? `${dayKey(day)}T${time}:00.000Z` : `${dayKey(day)}T23:59:59.000Z`;

const CalendarPage = () => {
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const [openQuestId, setOpenQuestId] = useState<string | null>(null);
  const [createDay, setCreateDay] = useState<Date | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [realtimeTick, setRealtimeTick] = useState(0);
  const { showToast } = useToast();
  const pomodoro = useOptionalPomodoro();
  const { createQuest, isLoading: isCreating, error: createError } = useCreateQuest();

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(cursor), WEEK_OPTIONS),
        end: endOfWeek(endOfMonth(cursor), WEEK_OPTIONS),
      }),
    [cursor],
  );
  const range = useMemo(
    () => ({ from: `${dayKey(days[0])}T00:00:00.000Z`, to: `${dayKey(days[days.length - 1])}T23:59:59.999Z` }),
    [days],
  );

  const { scheduled, unscheduled, isLoading, error, refetch, moveDueDate } = useCalendarQuests(range);

  useRealtimeRefresh(() => {
    void refetch();
    setRealtimeTick(tick => tick + 1);
  });

  const questsByDay = useMemo(() => {
    const map = new Map<string, Quest[]>();
    for (const quest of scheduled) {
      if (!quest.dueDate) {
        continue;
      }
      const key = quest.dueDate.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), quest]);
    }
    return map;
  }, [scheduled]);

  const handleMove = useCallback(
    async (questId: string, dueDate: string | null, description: string) => {
      const ok = await moveDueDate(questId, dueDate);
      if (ok) {
        setAnnouncement(`Prazo atualizado: ${description}.`);
      } else {
        const message = 'Não foi possível alterar o prazo. A alteração foi revertida.';
        setAnnouncement(message);
        showToast({ message });
      }
    },
    [moveDueDate, showToast],
  );

  const handleCreate = async (input: QuestInput) => {
    const created = await createQuest(input);
    if (created) {
      setIsCreateOpen(false);
      setCreateDay(null);
      void refetch();
    }
    return Boolean(created);
  };

  const createInitialValues = useMemo(() => (createDay ? { dueDate: dueDateForDay(createDay) } : null), [createDay]);

  useBoardShortcuts({
    onNewQuest: () => setIsCreateOpen(true),
  });

  const title = format(cursor, 'MMMM yyyy', { locale: ptBR });

  return (
    <div className="qb-calendar">
      <div className="qb-calendar__toolbar">
        <h1 className="qb-calendar__title">{title}</h1>
        <div className="qb-calendar__nav">
          <button
            type="button"
            className="qb-btn"
            aria-label="Mês anterior"
            onClick={() => setCursor(subMonths(cursor, 1))}>
            ‹
          </button>
          <button type="button" className="qb-btn" onClick={() => setCursor(startOfMonth(new Date()))}>
            Hoje
          </button>
          <button
            type="button"
            className="qb-btn"
            aria-label="Próximo mês"
            onClick={() => setCursor(addMonths(cursor, 1))}>
            ›
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="qb-drawer__error">
          {error.message}
        </p>
      )}

      <div className="qb-calendar__layout">
        <div>
          <div className="qb-calendar__weekdays" aria-hidden="true">
            {WEEKDAYS.map(weekday => (
              <span key={weekday}>{weekday}</span>
            ))}
          </div>
          <div className="qb-calendar__grid" aria-busy={isLoading}>
            {days.map(day => (
              <CalendarDayCell
                key={dayKey(day)}
                day={day}
                isCurrentMonth={isSameMonth(day, cursor)}
                isToday={isToday(day)}
                quests={questsByDay.get(dayKey(day)) ?? []}
                onDropQuest={(questId, target) => {
                  // Keep the time of day of quests that already had one; others (or "Sem prazo") end at 23:59:59.
                  const time = isoToBrTime(scheduled.find(quest => quest.id === questId)?.dueDate);
                  void handleMove(questId, dueDateForDay(target, time), `movida para ${format(target, 'dd/MM/yyyy')}`);
                }}
                onOpenQuest={quest => setOpenQuestId(quest.id)}
                onAddQuest={target => {
                  setCreateDay(target);
                  setIsCreateOpen(true);
                }}
              />
            ))}
          </div>
        </div>

        <CalendarUnscheduledSidebar
          quests={unscheduled}
          onDropQuest={questId => void handleMove(questId, null, 'missão sem prazo')}
          onOpenQuest={quest => setOpenQuestId(quest.id)}
        />
      </div>

      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      <CreateQuestModal
        opened={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          setCreateDay(null);
        }}
        onSubmit={handleCreate}
        isLoading={isCreating}
        errorMessage={createError?.message}
        initialValues={createInitialValues}
      />

      <QuestDetailDrawer
        questId={openQuestId}
        refreshKey={realtimeTick}
        onClose={() => setOpenQuestId(null)}
        onChanged={() => void refetch()}
        onFocus={pomodoro ? quest => pomodoro.focusQuest({ id: quest.id, title: quest.title }) : undefined}
      />
    </div>
  );
};

export default CalendarPage;
