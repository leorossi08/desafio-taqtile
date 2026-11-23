import { Button } from '@atomic/atm.button';
import { FaIcon } from '@atomic/atm.fa-icon';
import { TextInput } from '@atomic/atm.text-input';
import { H1 } from '@atomic/atm.typography';
import { Col, Row } from '@atomic/obj.grid';
import type { DueFilter, QuestDifficulty, QuestSortBy } from '@domain/model/quest.model';
import type * as React from 'react';
import { RiDeleteBinLine, RiMoonLine, RiSunLine } from 'react-icons/ri';
import { style } from './quest-board-header.component.style';
import { DUE_FILTER_OPTIONS, QUEST_DIFFICULTY_LABEL, SORT_OPTIONS } from './quest-presentation';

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
  onHelpClick?: () => void;
  searchInputRef?: React.Ref<HTMLInputElement>;
  availableTags?: string[];
  selectedTag?: string;
  onTagChange?: (tag: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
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
  onHelpClick,
  searchInputRef,
  availableTags = [],
  selectedTag = '',
  onTagChange,
  isDark = false,
  onToggleTheme,
}: QuestBoardHeaderProps) => {
  const classes = style();

  return (
    <Row cols={12} className={classes.row()}>
      <Col sm={6}>
        <span className={classes.eyebrow()}>TAQTILE · DESAFIO DE ESTÁGIO</span>
        <H1 className={classes.title()}>Quadro da Guilda</H1>
        <div className={classes.filtersRow()}>
          {onDifficultyToggle && (
            <div className={classes.filterGroup()}>
              <span className={classes.filterLabel()}>Dificuldade:</span>
              {(['easy', 'normal', 'high'] as const).map(diff => {
                const isSelected = selectedDifficulties.includes(diff);
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => onDifficultyToggle(diff)}
                    className={classes.difficultyChip({ selected: isSelected })}
                    aria-pressed={isSelected}>
                    {QUEST_DIFFICULTY_LABEL[diff]}
                  </button>
                );
              })}
            </div>
          )}
          {onDueFilterChange && (
            <div className={classes.filterGroup()}>
              <label htmlFor="due-filter-select" className={classes.filterLabel()}>
                Prazo:
              </label>
              <select
                id="due-filter-select"
                aria-label="Filtrar por prazo"
                value={dueFilter}
                onChange={e => onDueFilterChange(e.target.value as DueFilter)}
                className={classes.filterSelect()}>
                {DUE_FILTER_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          {onSortChange && (
            <div className={classes.filterGroup()}>
              <label htmlFor="sort-select" className={classes.filterLabel()}>
                Ordem:
              </label>
              <select
                id="sort-select"
                aria-label="Ordenar missões"
                value={sortBy}
                onChange={e => onSortChange(e.target.value as QuestSortBy)}
                className={classes.filterSelect()}>
                {SORT_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          {onTagChange && availableTags && availableTags.length > 0 && (
            <div className={classes.filterGroup()}>
              <label htmlFor="tag-filter-select" className={classes.filterLabel()}>
                Tag:
              </label>
              <select
                id="tag-filter-select"
                aria-label="Filtrar por tag"
                value={selectedTag}
                onChange={e => onTagChange(e.target.value)}
                className={classes.filterSelect()}>
                <option value="">Todas as tags</option>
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
              placeholder="Buscar missões..."
              value={searchValue}
              onChange={e => onSearchChange(typeof e === 'string' ? e : e.target.value)}
              aria-label="Buscar missões por título"
            />
          </div>
        )}
        {onHelpClick && (
          <button
            type="button"
            onClick={onHelpClick}
            aria-label="Atalhos de teclado"
            className={classes.themeToggleButton()}>
            ?
          </button>
        )}
        {onTrashClick && (
          <button type="button" onClick={onTrashClick} className="qb-header-button">
            <RiDeleteBinLine aria-hidden="true" />
            Cemitério
          </button>
        )}
        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
            className={classes.themeToggleButton()}>
            {isDark ? (
              <RiSunLine className={classes.themeToggleIcon()} />
            ) : (
              <RiMoonLine className={classes.themeToggleIcon()} />
            )}
          </button>
        )}
        <Button variant="cta" onClick={onCreateClick} className={classes.createButton()}>
          <FaIcon.StepperPlus />
          Nova missão
        </Button>
      </Col>
    </Row>
  );
};
