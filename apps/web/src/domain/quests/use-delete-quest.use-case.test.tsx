import { ApiError } from '@core/http/http-client';
import { deleteQuest } from '@data/quests/quests.datasource';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDeleteQuest } from './use-delete-quest.use-case';

vi.mock('@data/quests/quests.datasource', () => ({
  deleteQuest: vi.fn(),
}));

const deleteQuestMock = vi.mocked(deleteQuest);

describe('useDeleteQuest', () => {
  it('returns true on success', async () => {
    deleteQuestMock.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteQuest());

    let success = false;
    await act(async () => {
      success = await result.current.deleteQuest('q_1');
    });

    expect(success).toBe(true);
    expect(result.current.error).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('returns false and sets error when datasource fails', async () => {
    deleteQuestMock.mockRejectedValue(new ApiError('Erro ao deletar'));

    const { result } = renderHook(() => useDeleteQuest());

    let success = true;
    await act(async () => {
      success = await result.current.deleteQuest('q_1');
    });

    expect(success).toBe(false);
    expect(result.current.error?.message).toBe('Erro ao deletar');
  });
});
