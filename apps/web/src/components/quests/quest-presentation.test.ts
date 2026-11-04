import { describe, expect, it } from 'vitest';
import { QUEST_DIFFICULTY_LABEL, calculatePlayerProgress, formatQuestAge } from './quest-presentation';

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
});
