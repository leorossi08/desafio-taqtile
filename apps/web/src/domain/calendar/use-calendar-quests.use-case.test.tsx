import { listQuests, updateQuest } from '@data/quests/quests.datasource';
import type { Paginated, Quest } from '@domain/model/quest.model';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCalendarQuests } from './use-calendar-quests.use-case';

vi.mock('@data/quests/quests.datasource', () => ({ listQuests: vi.fn(), updateQuest: vi.fn() }));

const RANGE = { from: '2026-05-31T00:00:00.000Z', to: '2026-07-04T23:59:59.999Z' };

const mk = (id: string, status: Quest['status'], dueDate: string | null): Quest => ({
  id,
  title: id,
  description: 'd',
  status,
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
  dueDate,
});

const page = (nodes: Quest[]): Paginated<Quest> => ({
  nodes,
  count: nodes.length,
  pageInfo: { limit: 100, offset: 0, hasNextPage: false, hasPreviousPage: false },
});

const DATED = mk('q_dated', 'open', '2026-06-10T23:59:59.000Z');
const FREE_OPEN = mk('q_free_open', 'open', null);
const FREE_IP = mk('q_free_ip', 'in_progress', null);

beforeEach(() => {
  vi.mocked(updateQuest).mockReset();
  vi.mocked(listQuests)
    .mockReset()
    .mockImplementation(async params => {
      if (params?.dueFilter === 'no_due_date') {
        return page(params.status === 'open' ? [FREE_OPEN] : [FREE_IP]);
      }
      return page([DATED]);
    });
});

describe('useCalendarQuests', () => {
  it('loads quests in the visible range plus the open/in-progress ones without a due date', async () => {
    const { result } = renderHook(() => useCalendarQuests(RANGE));

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(listQuests).toHaveBeenCalledWith(
      expect.objectContaining({ dueFrom: RANGE.from, dueTo: RANGE.to }),
      expect.anything(),
    );
    expect(result.current.scheduled.map(q => q.id)).toEqual(['q_dated']);
    expect(result.current.unscheduled.map(q => q.id)).toEqual(['q_free_ip', 'q_free_open']);
  });

  it('optimistically schedules a quest and persists the new due date', async () => {
    vi.mocked(updateQuest).mockResolvedValue(mk('q_free_open', 'open', '2026-06-20T23:59:59.000Z'));
    const { result } = renderHook(() => useCalendarQuests(RANGE));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.moveDueDate('q_free_open', '2026-06-20T23:59:59.000Z');
    });

    expect(ok).toBe(true);
    expect(updateQuest).toHaveBeenCalledWith('q_free_open', { dueDate: '2026-06-20T23:59:59.000Z' });
    expect(result.current.scheduled.map(q => q.id)).toContain('q_free_open');
    expect(result.current.unscheduled.map(q => q.id)).not.toContain('q_free_open');
  });

  it('clears the due date (dueDate: null) moving the quest to the sidebar', async () => {
    vi.mocked(updateQuest).mockResolvedValue(mk('q_dated', 'open', null));
    const { result } = renderHook(() => useCalendarQuests(RANGE));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.moveDueDate('q_dated', null);
    });

    expect(updateQuest).toHaveBeenCalledWith('q_dated', { dueDate: null });
    expect(result.current.scheduled).toEqual([]);
    expect(result.current.unscheduled.map(q => q.id)).toContain('q_dated');
  });

  it('rolls back and reports failure when the server rejects the change', async () => {
    vi.mocked(updateQuest).mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useCalendarQuests(RANGE));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.moveDueDate('q_dated', '2026-06-25T23:59:59.000Z');
    });

    expect(ok).toBe(false);
    expect(result.current.scheduled.map(q => q.dueDate)).toEqual(['2026-06-10T23:59:59.000Z']);
  });

  it('returns false for unknown quests without calling the API', async () => {
    const { result } = renderHook(() => useCalendarQuests(RANGE));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.moveDueDate('q_nope', null);
    });

    expect(ok).toBe(false);
    expect(updateQuest).not.toHaveBeenCalled();
  });

  it('exposes load errors', async () => {
    vi.mocked(listQuests).mockRejectedValue(new Error('x'));
    const { result } = renderHook(() => useCalendarQuests(RANGE));

    await waitFor(() => expect(result.current.error?.message).toBe('Falha ao carregar o calendário'));
  });
});
