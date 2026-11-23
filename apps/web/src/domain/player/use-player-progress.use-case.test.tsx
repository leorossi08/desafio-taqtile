import { getPlayerProgress } from '@data/quests/quests.datasource';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlayerProgress } from './use-player-progress.use-case';

vi.mock('@data/quests/quests.datasource', () => ({ getPlayerProgress: vi.fn() }));
const getProgressMock = vi.mocked(getPlayerProgress);

const PROGRESS = {
  totalXp: 270,
  level: 3,
  currentLevelXp: 70,
  progressPercent: 70,
  countsByStatus: { open: 1, inProgress: 2, resolved: 23 },
  overdueCount: 1,
  currentStreakDays: 2,
  longestStreakDays: 4,
  achievements: [],
};

beforeEach(() => {
  getProgressMock.mockReset();
});

describe('usePlayerProgress', () => {
  it('loads the server progress', async () => {
    getProgressMock.mockResolvedValue(PROGRESS);
    const { result } = renderHook(() => usePlayerProgress());

    await waitFor(() => expect(result.current.progress).toEqual(PROGRESS));
  });

  it('refetches on demand', async () => {
    getProgressMock.mockResolvedValue(PROGRESS);
    const { result } = renderHook(() => usePlayerProgress());
    await waitFor(() => expect(result.current.progress).not.toBeNull());

    getProgressMock.mockResolvedValue({ ...PROGRESS, totalXp: 320, level: 4 });
    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.progress?.totalXp).toBe(320);
  });

  it('keeps previous progress and exposes the error on failure', async () => {
    getProgressMock.mockResolvedValue(PROGRESS);
    const { result } = renderHook(() => usePlayerProgress());
    await waitFor(() => expect(result.current.progress).not.toBeNull());

    getProgressMock.mockImplementation(async () => {
      throw new Error('x');
    });
    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.progress).toEqual(PROGRESS);
    expect(result.current.error?.message).toBe('Falha ao carregar o progresso');
  });
});
