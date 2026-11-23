import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useBoardUrlFilters } from './use-board-url-filters';

const setup = (initialUrl = '/') => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initialUrl]}>{children}</MemoryRouter>
  );
  return renderHook(
    () => {
      const location = useLocation();
      return { filters: useBoardUrlFilters(), search: location.search };
    },
    { wrapper },
  );
};

describe('useBoardUrlFilters', () => {
  it('has sensible defaults with an empty URL', () => {
    const { result } = setup();

    expect(result.current.filters).toMatchObject({
      search: '',
      difficulties: [],
      tag: '',
      dueFilter: 'all',
      sortBy: 'created_desc',
    });
  });

  it('reads every filter from the URL', () => {
    const { result } = setup('/?q=dragao&difficulty=easy,high&tag=ui&due=due_week&sort=due_asc');

    expect(result.current.filters).toMatchObject({
      search: 'dragao',
      difficulties: ['easy', 'high'],
      tag: 'ui',
      dueFilter: 'due_week',
      sortBy: 'due_asc',
    });
  });

  it('ignores invalid values', () => {
    const { result } = setup('/?difficulty=legendary,easy,easy&due=nope&sort=bogus');

    expect(result.current.filters.difficulties).toEqual(['easy']);
    expect(result.current.filters.dueFilter).toBe('all');
    expect(result.current.filters.sortBy).toBe('created_desc');
  });

  it('writes filters to the URL and omits defaults', () => {
    const { result } = setup();

    act(() => result.current.filters.setSearch('dragão'));
    act(() => result.current.filters.setTag('ui'));
    act(() => result.current.filters.setDueFilter('overdue'));
    act(() => result.current.filters.setSortBy('xp_desc'));
    act(() => result.current.filters.toggleDifficulty('easy'));
    act(() => result.current.filters.toggleDifficulty('high'));

    const params = new URLSearchParams(result.current.search);
    expect(params.get('q')).toBe('dragão');
    expect(params.get('tag')).toBe('ui');
    expect(params.get('due')).toBe('overdue');
    expect(params.get('sort')).toBe('xp_desc');
    expect(params.get('difficulty')).toBe('easy,high');

    act(() => result.current.filters.setSearch(''));
    act(() => result.current.filters.setDueFilter('all'));
    act(() => result.current.filters.setSortBy('created_desc'));
    act(() => result.current.filters.toggleDifficulty('easy'));
    act(() => result.current.filters.toggleDifficulty('high'));
    act(() => result.current.filters.setTag(''));

    expect(result.current.search).toBe('');
  });
});
