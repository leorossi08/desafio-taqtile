import { describe, expect, it } from 'vitest';
import {
  QUEST_DIFFICULTY_LABEL,
  brDateToIsoEndOfDay,
  brDateToNativeDateValue,
  calculatePlayerProgress,
  formatDateInputMask,
  formatQuestAge,
  formatQuestDueDate,
  getLevelTitle,
  isQuestOverdue,
  isoToBrDate,
  nativeDateValueToBrDate,
  sortQuestsByXp,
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

  describe('calculatePlayerProgress', () => {
    it('returns level 1 and 0 XP when there are no resolved quests', () => {
      const result = calculatePlayerProgress([
        { status: 'open', xpReward: 25 },
        { status: 'in_progress', xpReward: 50 },
      ]);

      expect(result).toEqual({
        totalXp: 0,
        level: 1,
        currentLevelXp: 0,
        progressPercent: 0,
      });
    });

    it('sums XP of resolved quests and computes current level progress', () => {
      const result = calculatePlayerProgress([
        { status: 'resolved', xpReward: 25 },
        { status: 'resolved', xpReward: 50 },
        { status: 'in_progress', xpReward: 10 },
      ]);

      expect(result).toEqual({
        totalXp: 75,
        level: 1,
        currentLevelXp: 75,
        progressPercent: 75,
      });
    });

    it('increments level every 100 XP', () => {
      const result = calculatePlayerProgress([
        { status: 'resolved', xpReward: 50 },
        { status: 'resolved', xpReward: 50 },
        { status: 'resolved', xpReward: 25 },
      ]);

      expect(result).toEqual({
        totalXp: 125,
        level: 2,
        currentLevelXp: 25,
        progressPercent: 25,
      });
    });
  });

  describe('sortQuestsByXp', () => {
    const list = [{ xpReward: 10 }, { xpReward: 50 }, { xpReward: 25 }];

    it('returns original list for default order', () => {
      expect(sortQuestsByXp(list, 'default')).toEqual(list);
    });

    it('sorts descending by xpReward for desc order', () => {
      expect(sortQuestsByXp(list, 'desc')).toEqual([{ xpReward: 50 }, { xpReward: 25 }, { xpReward: 10 }]);
    });

    it('sorts ascending by xpReward for asc order', () => {
      expect(sortQuestsByXp(list, 'asc')).toEqual([{ xpReward: 10 }, { xpReward: 25 }, { xpReward: 50 }]);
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
});
