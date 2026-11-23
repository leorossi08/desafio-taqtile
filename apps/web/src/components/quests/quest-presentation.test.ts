import { describe, expect, it } from 'vitest';
import {
  QUEST_DIFFICULTY_LABEL,
  brDateToIsoEndOfDay,
  brDateToNativeDateValue,
  progressFromTotalXp,
  questXpDelta,
  formatDateInputMask,
  formatQuestAge,
  formatQuestDueDate,
  describeQuestEvent,
  formatQuestAge as formatAge,
  formatTimeInputMask,
  hasExplicitDueTime,
  isValidTime,
  isoToBrTime,
  getLevelTitle,
  isQuestOverdue,
  isoToBrDate,
  nativeDateValueToBrDate,
} from './quest-presentation';

describe('quest-presentation', () => {
  it('has a label for every quest difficulty', () => {
    expect(QUEST_DIFFICULTY_LABEL).toEqual({
      easy: 'Fácil',
      normal: 'Normal',
      high: 'Difícil',
    });
  });

  it('formats a recent date as a relative age', () => {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    expect(formatQuestAge(oneHourAgo)).toBe('Aberta há cerca de 1 hora');
  });

  describe('progressFromTotalXp', () => {
    it('returns level 1 and 0 XP for no experience', () => {
      expect(progressFromTotalXp(0)).toEqual({ totalXp: 0, level: 1, currentLevelXp: 0, progressPercent: 0 });
    });

    it('computes the progress inside the current level', () => {
      expect(progressFromTotalXp(75)).toEqual({ totalXp: 75, level: 1, currentLevelXp: 75, progressPercent: 75 });
    });

    it('increments level every 100 XP', () => {
      expect(progressFromTotalXp(125)).toEqual({ totalXp: 125, level: 2, currentLevelXp: 25, progressPercent: 25 });
    });

    it('never goes negative', () => {
      expect(progressFromTotalXp(-30).totalXp).toBe(0);
    });
  });

  describe('questXpDelta', () => {
    it('adds XP when a quest becomes resolved', () => {
      expect(questXpDelta('in_progress', 'resolved', 50)).toBe(50);
    });

    it('removes XP when a resolved quest is reopened', () => {
      expect(questXpDelta('resolved', 'in_progress', 50)).toBe(-50);
    });

    it('is zero for moves that do not touch the resolved column', () => {
      expect(questXpDelta('open', 'in_progress', 50)).toBe(0);
      expect(questXpDelta('open', 'open', 50)).toBe(0);
    });
  });

  describe('getLevelTitle', () => {
    it('maps levels to RPG titles', () => {
      expect(getLevelTitle(1)).toBe('Recruta');
      expect(getLevelTitle(2)).toBe('Aventureiro');
      expect(getLevelTitle(3)).toBe('Guerreiro');
      expect(getLevelTitle(4)).toBe('Mestre');
      expect(getLevelTitle(5)).toBe('Lenda');
      expect(getLevelTitle(10)).toBe('Lenda');
    });
  });

  describe('isQuestOverdue', () => {
    it('returns false when no dueDate is present', () => {
      expect(isQuestOverdue({ status: 'open' })).toBe(false);
    });

    it('returns false when quest is resolved even if due date is in the past', () => {
      const past = new Date(Date.now() - 100000).toISOString();
      expect(isQuestOverdue({ status: 'resolved', dueDate: past })).toBe(false);
    });

    it('returns true when quest is open or in_progress and dueDate is past', () => {
      const past = new Date(Date.now() - 100000).toISOString();
      expect(isQuestOverdue({ status: 'open', dueDate: past })).toBe(true);
      expect(isQuestOverdue({ status: 'in_progress', dueDate: past })).toBe(true);
    });

    it('returns false when dueDate is in the future', () => {
      const future = new Date(Date.now() + 100000).toISOString();
      expect(isQuestOverdue({ status: 'open', dueDate: future })).toBe(false);
    });
  });

  describe('formatQuestDueDate', () => {
    it('formats UTC ISO date string to pt-BR date format', () => {
      expect(formatQuestDueDate('2026-12-25T00:00:00.000Z')).toBe('Prazo: 25/12/2026');
    });
  });

  describe('due time (HH:mm)', () => {
    it('masks time input progressively', () => {
      expect(formatTimeInputMask('1')).toBe('1');
      expect(formatTimeInputMask('14')).toBe('14');
      expect(formatTimeInputMask('143')).toBe('14:3');
      expect(formatTimeInputMask('1430')).toBe('14:30');
      expect(formatTimeInputMask('14:30xx99')).toBe('14:30');
      expect(formatTimeInputMask('')).toBe('');
    });

    it('validates times between 00:00 and 23:59', () => {
      expect(isValidTime('00:00')).toBe(true);
      expect(isValidTime('23:59')).toBe(true);
      expect(isValidTime('14:30')).toBe(true);
      expect(isValidTime('24:00')).toBe(false);
      expect(isValidTime('25:99')).toBe(false);
      expect(isValidTime('12:60')).toBe(false);
      expect(isValidTime('1:30')).toBe(false);
      expect(isValidTime('')).toBe(false);
    });

    it('tells explicit times from the end-of-day / midnight sentinels', () => {
      expect(hasExplicitDueTime('2026-12-31T14:30:00.000Z')).toBe(true);
      expect(hasExplicitDueTime('2026-12-31T23:59:00.000Z')).toBe(true);
      expect(hasExplicitDueTime('2026-12-31T23:59:59.000Z')).toBe(false);
      expect(hasExplicitDueTime('2026-12-31T00:00:00.000Z')).toBe(false);
      expect(hasExplicitDueTime(null)).toBe(false);
      expect(hasExplicitDueTime(undefined)).toBe(false);
      expect(hasExplicitDueTime('garbage')).toBe(false);
    });

    it('extracts HH:mm only when the time is explicit', () => {
      expect(isoToBrTime('2026-11-20T14:30:00.000Z')).toBe('14:30');
      expect(isoToBrTime('2026-11-20T23:59:59.000Z')).toBe('');
      expect(isoToBrTime(null)).toBe('');
    });

    it('builds the ISO instant with the time, keeping the end of day by default', () => {
      expect(brDateToIsoEndOfDay('31/12/2026', '14:30')).toBe('2026-12-31T14:30:00.000Z');
      expect(brDateToIsoEndOfDay('31/12/2026', '00:05')).toBe('2026-12-31T00:05:00.000Z');
      expect(brDateToIsoEndOfDay('31/12/2026', '')).toBe('2026-12-31T23:59:59.000Z');
      expect(brDateToIsoEndOfDay('31/12/2026', '   ')).toBe('2026-12-31T23:59:59.000Z');
      expect(brDateToIsoEndOfDay('31/12/2026')).toBe('2026-12-31T23:59:59.000Z');
      expect(brDateToIsoEndOfDay('31/12/2026', '25:99')).toBeNull();
      expect(brDateToIsoEndOfDay('31/02/2026', '10:00')).toBeNull();
    });

    it('formats the deadline with and without time for both locales', () => {
      expect(formatQuestDueDate('2026-12-25T23:59:59.000Z')).toBe('Prazo: 25/12/2026');
      expect(formatQuestDueDate('2026-12-25T14:30:00.000Z')).toBe('Prazo: 25/12/2026 às 14:30');
      expect(formatQuestDueDate('2026-12-25T23:59:59.000Z', 'en-US')).toBe('Due: 12/25/2026');
      expect(formatQuestDueDate('2026-12-25T14:30:00.000Z', 'en-US')).toBe('Due: 12/25/2026 at 14:30');
    });
  });

  describe('Brazilian dd/mm/yyyy date input helpers', () => {
    it('masks numeric input progressively as dd/mm/yyyy', () => {
      expect(formatDateInputMask('3')).toBe('3');
      expect(formatDateInputMask('31')).toBe('31');
      expect(formatDateInputMask('311')).toBe('31/1');
      expect(formatDateInputMask('3112')).toBe('31/12');
      expect(formatDateInputMask('31122026')).toBe('31/12/2026');
      expect(formatDateInputMask('31/12/202699')).toBe('31/12/2026');
      expect(formatDateInputMask('31-12-2026abc')).toBe('31/12/2026');
    });

    it('converts ISO strings and native date values to dd/mm/yyyy', () => {
      expect(isoToBrDate('2026-12-31T23:59:59.000Z')).toBe('31/12/2026');
      expect(isoToBrDate(null)).toBe('');
      expect(isoToBrDate(undefined)).toBe('');
      expect(nativeDateValueToBrDate('2026-11-20')).toBe('20/11/2026');
      expect(nativeDateValueToBrDate('')).toBe('');
    });

    it('validates and converts dd/mm/yyyy to end-of-day UTC ISO string', () => {
      expect(brDateToIsoEndOfDay('31/12/2026')).toBe('2026-12-31T23:59:59.000Z');
      expect(brDateToIsoEndOfDay('29/02/2028')).toBe('2028-02-29T23:59:59.000Z');
      expect(brDateToIsoEndOfDay('31/02/2026')).toBeNull();
      expect(brDateToIsoEndOfDay('29/02/2026')).toBeNull();
      expect(brDateToIsoEndOfDay('12/05')).toBeNull();
      expect(brDateToIsoEndOfDay('31/12/1899')).toBeNull();
    });

    it('converts valid dd/mm/yyyy to native YYYY-MM-DD and rejects invalid dates', () => {
      expect(brDateToNativeDateValue('31/12/2026')).toBe('2026-12-31');
      expect(brDateToNativeDateValue('31/02/2026')).toBe('');
      expect(brDateToNativeDateValue('12/05')).toBe('');
    });
  });

  describe('localized helpers', () => {
    it('describes timeline events in both languages', () => {
      const event = { type: 'status_changed', payload: { from: 'open', to: 'in_progress' } };
      expect(describeQuestEvent(event)).toBe('Movida de Pergaminhos Novos para Em Jornada.');
      expect(describeQuestEvent(event, 'en-US')).toBe('Moved from New Scrolls to On a Journey.');
      expect(describeQuestEvent({ type: 'step_completed', payload: { title: 'A' } }, 'en-US')).toBe(
        'Step "A" completed.',
      );
      expect(describeQuestEvent({ type: 'updated', payload: { fields: ['dueDate'] } }, 'en-US')).toBe(
        'Quest edited (deadline).',
      );
    });

    it('formats the quest age and level title per locale', () => {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      expect(formatAge(oneHourAgo, 'en-US')).toBe('Opened about 1 hour ago');
      expect(getLevelTitle(3, 'en-US')).toBe('Warrior');
    });
  });
});
