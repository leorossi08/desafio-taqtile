import type { QuestDetail } from '@domain/model/quest.model';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuestDetail } from './use-quest-detail.use-case';

vi.mock('@data/quests/quests.datasource', () => ({
  getQuest: vi.fn(),
  listQuestEvents: vi.fn(),
  addQuestStep: vi.fn(),
  updateQuestStep: vi.fn(),
  deleteQuestStep: vi.fn(),
  updateQuest: vi.fn(),
}));
import {
  addQuestStep,
  deleteQuestStep,
  getQuest,
  listQuestEvents,
  updateQuest,
  updateQuestStep,
} from '@data/quests/quests.datasource';

const DETAIL: QuestDetail = {
  id: 'q_1',
  title: 'Q',
  description: 'D',
  status: 'open',
  difficulty: 'normal',
  xpReward: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
  steps: [],
};

beforeEach(() => {
  vi.mocked(getQuest).mockReset().mockResolvedValue(DETAIL);
  vi.mocked(listQuestEvents).mockReset().mockResolvedValue([]);
  vi.mocked(addQuestStep).mockReset();
  vi.mocked(updateQuestStep).mockReset();
  vi.mocked(deleteQuestStep).mockReset();
  vi.mocked(updateQuest).mockReset();
});

describe('useQuestDetail', () => {
  it('does nothing without a quest id', () => {
    const { result } = renderHook(() => useQuestDetail(null));

    expect(getQuest).not.toHaveBeenCalled();
    expect(result.current.quest).toBeNull();
  });

  it('loads the quest and its timeline', async () => {
    const { result } = renderHook(() => useQuestDetail('q_1'));

    await waitFor(() => expect(result.current.quest).toEqual(DETAIL));
    expect(listQuestEvents).toHaveBeenCalledWith('q_1', expect.anything());
  });

  it('adds a step, updates the detail and notifies', async () => {
    const withStep = { ...DETAIL, steps: [{ id: 'qs_1', title: 'A', done: false, position: 0, createdAt: 'x' }] };
    vi.mocked(addQuestStep).mockResolvedValue(withStep);
    const onChanged = vi.fn();
    const { result } = renderHook(() => useQuestDetail('q_1', onChanged));
    await waitFor(() => expect(result.current.quest).not.toBeNull());

    let ok = false;
    await act(async () => {
      ok = await result.current.addStep('A');
    });

    expect(ok).toBe(true);
    expect(result.current.quest?.steps).toHaveLength(1);
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('toggles a step passing the auto-complete flag', async () => {
    vi.mocked(updateQuestStep).mockResolvedValue({ ...DETAIL, status: 'resolved' });
    const { result } = renderHook(() => useQuestDetail('q_1'));
    await waitFor(() => expect(result.current.quest).not.toBeNull());

    await act(async () => {
      await result.current.toggleStep('qs_1', true, true);
    });

    expect(updateQuestStep).toHaveBeenCalledWith('q_1', 'qs_1', { done: true, autoCompleteQuest: true });
    expect(result.current.quest?.status).toBe('resolved');
  });

  it('reloads the quest after removing a step', async () => {
    vi.mocked(deleteQuestStep).mockResolvedValue(undefined);
    const { result } = renderHook(() => useQuestDetail('q_1'));
    await waitFor(() => expect(result.current.quest).not.toBeNull());
    vi.mocked(getQuest).mockClear();

    await act(async () => {
      await result.current.removeStep('qs_1');
    });

    expect(deleteQuestStep).toHaveBeenCalledWith('q_1', 'qs_1');
    expect(getQuest).toHaveBeenCalledTimes(1);
  });

  it('reports a failure without notifying', async () => {
    vi.mocked(addQuestStep).mockRejectedValue(new Error('boom'));
    const onChanged = vi.fn();
    const { result } = renderHook(() => useQuestDetail('q_1', onChanged));
    await waitFor(() => expect(result.current.quest).not.toBeNull());

    let ok = true;
    await act(async () => {
      ok = await result.current.addStep('A');
    });

    expect(ok).toBe(false);
    expect(result.current.error?.message).toBe('Falha ao adicionar a etapa');
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('updates (and clears) the due date, reloading the quest afterwards', async () => {
    vi.mocked(updateQuest).mockResolvedValue(DETAIL);
    const onChanged = vi.fn();
    const { result } = renderHook(() => useQuestDetail('q_1', onChanged));
    await waitFor(() => expect(result.current.quest).not.toBeNull());
    vi.mocked(getQuest).mockClear();

    await act(async () => {
      await result.current.updateDueDate('2026-11-20T14:30:00.000Z');
    });
    expect(updateQuest).toHaveBeenLastCalledWith('q_1', { dueDate: '2026-11-20T14:30:00.000Z' });
    expect(getQuest).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.updateDueDate(null);
    });
    expect(updateQuest).toHaveBeenLastCalledWith('q_1', { dueDate: null });
    expect(onChanged).toHaveBeenCalledTimes(2);
  });
});
