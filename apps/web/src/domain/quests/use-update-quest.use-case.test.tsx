import { ApiError } from '@core/http/http-client';
import { updateQuest } from '@data/quests/quests.datasource';
import type { Quest } from '@domain/model/quest.model';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useUpdateQuest } from './use-update-quest.use-case';

vi.mock('@data/quests/quests.datasource', () => ({
  updateQuest: vi.fn(),
}));

const updateQuestMock = vi.mocked(updateQuest);

const QUEST: Quest = {
  id: 'q_1',
  title: 'Enfrentar o dragão',
  description: 'Derrote a besta',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('useUpdateQuest', () => {
  it('returns the updated quest on success', async () => {
    updateQuestMock.mockResolvedValue({ ...QUEST, title: 'Novo título' });

    const { result } = renderHook(() => useUpdateQuest());

    let updated: Quest | null = null;
    await act(async () => {
      updated = await result.current.updateQuest('q_1', { title: 'Novo título' });
    });

    expect(updated).toEqual({ ...QUEST, title: 'Novo título' });
    expect(result.current.error).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('returns null and sets an ApiError when the datasource rejects', async () => {
    updateQuestMock.mockRejectedValue(new ApiError('falhou ao atualizar'));

    const { result } = renderHook(() => useUpdateQuest());

    let updated: Quest | null = QUEST;
    await act(async () => {
      updated = await result.current.updateQuest('q_1', { status: 'in_progress' });
    });

    expect(updated).toBeNull();
    expect(result.current.error).toBeInstanceOf(ApiError);
    expect(result.current.error?.message).toBe('falhou ao atualizar');
  });

  it('wraps a non-ApiError rejection in a generic ApiError', async () => {
    updateQuestMock.mockRejectedValue(new Error('network error'));

    const { result } = renderHook(() => useUpdateQuest());

    await act(async () => {
      await result.current.updateQuest('q_1', { status: 'in_progress' });
    });

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect(result.current.error?.message).toBe('Falha ao atualizar a missão');
  });
});
