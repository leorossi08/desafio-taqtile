import type { DueFilter, QuestDifficulty, QuestSortBy } from '@domain/model/quest.model';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

const DIFFICULTIES: QuestDifficulty[] = ['easy', 'normal', 'high'];
const DUE_FILTERS: DueFilter[] = ['all', 'overdue', 'due_week', 'no_due_date'];
const SORTS: QuestSortBy[] = ['created_desc', 'xp_desc', 'xp_asc', 'due_asc', 'due_desc'];

const parseDifficulties = (raw: string | null): QuestDifficulty[] =>
  (raw ?? '')
    .split(',')
    .filter((value): value is QuestDifficulty => DIFFICULTIES.includes(value as QuestDifficulty))
    .filter((value, index, all) => all.indexOf(value) === index);

/**
 * Board filters kept in the URL (`q`, `difficulty`, `tag`, `due`, `sort`) so a filtered view can be
 * bookmarked, shared and survives a reload. Default values are omitted from the URL.
 */
export function useBoardUrlFilters() {
  const [params, setParams] = useSearchParams();

  const search = params.get('q') ?? '';
  const tag = params.get('tag') ?? '';
  const difficultyParam = params.get('difficulty');
  const difficulties = useMemo(() => parseDifficulties(difficultyParam), [difficultyParam]);
  const dueParam = params.get('due');
  const dueFilter: DueFilter = DUE_FILTERS.includes(dueParam as DueFilter) ? (dueParam as DueFilter) : 'all';
  const sortParam = params.get('sort');
  const sortBy: QuestSortBy = SORTS.includes(sortParam as QuestSortBy) ? (sortParam as QuestSortBy) : 'created_desc';

  const update = useCallback(
    (changes: Record<string, string | null>) => {
      setParams(
        previous => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(changes)) {
            if (value) {
              next.set(key, value);
            } else {
              next.delete(key);
            }
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const setSearch = useCallback((value: string) => update({ q: value || null }), [update]);
  const setTag = useCallback((value: string) => update({ tag: value || null }), [update]);
  const setDueFilter = useCallback((value: DueFilter) => update({ due: value === 'all' ? null : value }), [update]);
  const setSortBy = useCallback(
    (value: QuestSortBy) => update({ sort: value === 'created_desc' ? null : value }),
    [update],
  );
  const toggleDifficulty = useCallback(
    (difficulty: QuestDifficulty) => {
      setParams(
        previous => {
          const next = new URLSearchParams(previous);
          const current = parseDifficulties(previous.get('difficulty'));
          const updated = current.includes(difficulty)
            ? current.filter(value => value !== difficulty)
            : [...current, difficulty];
          if (updated.length > 0) {
            next.set('difficulty', updated.join(','));
          } else {
            next.delete('difficulty');
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  return { search, difficulties, tag, dueFilter, sortBy, setSearch, setTag, setDueFilter, setSortBy, toggleDifficulty };
}
