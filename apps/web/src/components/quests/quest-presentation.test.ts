import { describe, expect, it } from 'vitest';
import {
  QUEST_DIFFICULTY_LABEL,
  calculatePlayerProgress,
  formatQuestAge,
  getLevelTitle,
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
});
