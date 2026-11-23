import { Button } from '@atomic/atm.button';
import { FaIcon } from '@atomic/atm.fa-icon';
import { TextInput } from '@atomic/atm.text-input';
import { H1 } from '@atomic/atm.typography';
import { Col, Row } from '@atomic/obj.grid';
import { useI18n } from '@core/i18n/i18n.context';
import type { DueFilter, QuestDifficulty, QuestSortBy } from '@domain/model/quest.model';
import type * as React from 'react';
import { RiDeleteBinLine } from 'react-icons/ri';
import { style } from './quest-board-header.component.style';
import { DUE_FILTER_OPTIONS, SORT_OPTIONS } from './quest-presentation';

interface QuestBoardHeaderProps {
  onCreateClick: () => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  selectedDifficulties?: QuestDifficulty[];
  onDifficultyToggle?: (difficulty: QuestDifficulty) => void;
  sortBy?: QuestSortBy;
  onSortChange?: (sort: QuestSortBy) => void;
  dueFilter?: DueFilter;
  onDueFilterChange?: (filter: DueFilter) => void;
  onTrashClick?: () => void;
  searchInputRef?: React.Ref<HTMLInputElement>;
  availableTags?: string[];
  selectedTag?: string;
  onTagChange?: (tag: string) => void;
}

export const QuestBoardHeader = ({
  onCreateClick,
  searchValue = '',
  onSearchChange,
  selectedDifficulties = [],
  onDifficultyToggle,
  sortBy = 'created_desc',
  onSortChange,
  dueFilter = 'all',
  onDueFilterChange,
  onTrashClick,
  searchInputRef,
  availableTags = [],
  selectedTag = '',
  onTagChange,
}: QuestBoardHeaderProps) => {
  const { t } = useI18n();
  const classes = style();

  return (
    <Row cols={12} className={classes.row()}>
      <Col sm={6}>
        <span className={classes.eyebrow()}>{t.board.eyebrow}</span>
        <H1 className={classes.title()}>{t.board.title}</H1>
        <div className={classes.filtersRow()}>
          {onDifficultyToggle && (
            <div className={classes.filterGroup()}>
              <span className={classes.filterLabel()}>{t.board.difficultyLabel}</span>
              {(['easy', 'normal', 'high'] as const).map(diff => {
                const isSelected = selectedDifficulties.includes(diff);
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => onDifficultyToggle(diff)}
                    className={classes.difficultyChip({ selected: isSelected })}
                    aria-pressed={isSelected}>
                    {t.board.difficulty[diff]}
                  </button>
                );
              })}
            </div>
          )}
          {onDueFilterChange && (
            <div className={classes.filterGroup()}>
              <label htmlFor="due-filter-select" className={classes.filterLabel()}>
                {t.board.dueLabel}
              </label>
              <select
                id="due-filter-select"
                aria-label={t.board.filterByDue}
                value={dueFilter}
                onChange={e => onDueFilterChange(e.target.value as DueFilter)}
                className={classes.filterSelect()}>
                {DUE_FILTER_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {t.board.due[option.value]}
                  </option>
                ))}
              </select>
            </div>
          )}
          {onSortChange && (
            <div className={classes.filterGroup()}>
              <label htmlFor="sort-select" className={classes.filterLabel()}>
                {t.board.sortLabel}
              </label>
              <select
                id="sort-select"
                aria-label={t.board.sortQuests}
                value={sortBy}
                onChange={e => onSortChange(e.target.value as QuestSortBy)}
                className={classes.filterSelect()}>
                {SORT_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {t.board.sort[option.value]}
                  </option>
                ))}
              </select>
            </div>
          )}
          {onTagChange && availableTags && availableTags.length > 0 && (
            <div className={classes.filterGroup()}>
              <label htmlFor="tag-filter-select" className={classes.filterLabel()}>
                {t.board.tagLabel}
              </label>
              <select
                id="tag-filter-select"
                aria-label={t.board.filterByTag}
                value={selectedTag}
                onChange={e => onTagChange(e.target.value)}
                className={classes.filterSelect()}>
                <option value="">{t.board.allTags}</option>
                {availableTags.map(tag => (
                  <option key={tag} value={tag}>
                    #{tag}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </Col>
      <Col sm={6} className={classes.actionsCol()}>
        {onSearchChange && (
          <div className={classes.searchWrapper()}>
            <TextInput
              ref={searchInputRef}
              placeholder={t.board.searchPlaceholder}
              value={searchValue}
              onChange={e => onSearchChange(typeof e === 'string' ? e : e.target.value)}
              aria-label={t.board.searchAria}
            />
          </div>
        )}
        {onTrashClick && (
          <button type="button" onClick={onTrashClick} className="qb-header-button">
            <RiDeleteBinLine aria-hidden="true" />
            {t.board.graveyard}
          </button>
        )}
        <Button variant="cta" onClick={onCreateClick} className={classes.createButton()}>
          <FaIcon.StepperPlus />
          {t.board.newQuest}
        </Button>
      </Col>
    </Row>
  );
};
