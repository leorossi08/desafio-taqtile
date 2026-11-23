import type { Paginated, Quest } from '@domain/model/quest.model';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuestBoardColumns } from './use-quest-board-columns.use-case';

vi.mock('@data/quests/quests.datasource', () => ({ listQuests: vi.fn() }));
import { listQuests } from '@data/quests/quests.datasource';

const listQuestsMock = vi.mocked(listQuests);

const quest = (id: string, status: Quest['status']): Quest => ({
  id,
  title: id,
  description: 'd',
  status,
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
});

const page = (nodes: Quest[], count = nodes.length, hasNextPage = false): Paginated<Quest> => ({
  nodes,
  count,
  pageInfo: { limit: 20, offset: 0, hasNextPage, hasPreviousPage: false },
});

beforeEach(() => {
  listQuestsMock.mockReset();
  listQuestsMock.mockImplementation(async params => {
    const status = params?.status ?? 'open';
    if ((params?.offset ?? 0) > 0) {
      return page([quest(`${status}_page2`, status)], 21);
    }
    return page([quest(`${status}_1`, status)], 21, status === 'open');
  });
});

describe('useQuestBoardColumns', () => {
  it('loads each status column independently with limit 20 and keeps the real total', async () => {
    const { result } = renderHook(() =>
      useQuestBoardColumns({ search: 'x', difficulties: ['easy'], sortBy: 'xp_desc' }),
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const statuses = listQuestsMock.mock.calls.map(([params]) => params?.status).sort();
    expect(statuses).toEqual(['in_progress', 'open', 'resolved']);
    expect(listQuestsMock).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 20, offset: 0, search: 'x', difficulties: ['easy'], sortBy: 'xp_desc' }),
      expect.anything(),
    );
    expect(result.current.columns.open.count).toBe(21);
    expect(result.current.columns.open.hasNextPage).toBe(true);
    expect(result.current.columns.resolved.hasNextPage).toBe(false);
  });

  it('loads more for a single column, appending without duplicates', async () => {
    const { result } = renderHook(() => useQuestBoardColumns());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    listQuestsMock.mockClear();

    await act(async () => {
      await result.current.loadMore('open');
    });

    expect(listQuestsMock).toHaveBeenCalledTimes(1);
    expect(listQuestsMock).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'open', offset: 1, limit: 20 }),
      expect.anything(),
    );
    expect(result.current.columns.open.quests.map(q => q.id)).toEqual(['open_1', 'open_page2']);
    expect(result.current.columns.in_progress.quests.map(q => q.id)).toEqual(['in_progress_1']);
  });

  it('does not load more when the column has no next page', async () => {
    const { result } = renderHook(() => useQuestBoardColumns());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    listQuestsMock.mockClear();

    await act(async () => {
      await result.current.loadMore('resolved');
    });

    expect(listQuestsMock).not.toHaveBeenCalled();
  });

  it('refetch keeps the already loaded size of each column', async () => {
    const { result } = renderHook(() => useQuestBoardColumns());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.loadMore('open');
    });
    listQuestsMock.mockClear();

    await act(async () => {
      await result.current.refetch();
    });

    expect(listQuestsMock).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'open', limit: 20, offset: 0 }),
      expect.anything(),
    );
  });

  it('exposes load errors', async () => {
    listQuestsMock.mockRejectedValue(new Error('x'));
    const { result } = renderHook(() => useQuestBoardColumns());

    await waitFor(() => expect(result.current.error?.message).toBe('Falha ao carregar as missões'));
  });
});
