import { Button } from '@atomic/atm.button';
import { FaIcon } from '@atomic/atm.fa-icon';
import { TextInput } from '@atomic/atm.text-input';
import { H1 } from '@atomic/atm.typography';
import { Col, Row } from '@atomic/obj.grid';
import type { QuestDifficulty } from '@domain/model/quest.model';
import { RiMoonLine, RiSunLine } from 'react-icons/ri';
import { style } from './quest-board-header.component.style';
import { QUEST_DIFFICULTY_LABEL, type XpSortOrder } from './quest-presentation';

interface QuestBoardHeaderProps {
  onCreateClick: () => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  selectedDifficulties?: QuestDifficulty[];
  onDifficultyToggle?: (difficulty: QuestDifficulty) => void;
  xpSort?: XpSortOrder;
  onXpSortChange?: (sort: XpSortOrder) => void;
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
  xpSort = 'default',
  onXpSortChange,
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
          {onXpSortChange && (
            <div className={classes.filterGroup()}>
              <label htmlFor="xp-sort-select" className={classes.filterLabel()}>
                XP:
              </label>
              <select
                id="xp-sort-select"
                aria-label="Ordenar por XP"
                value={xpSort}
                onChange={e => onXpSortChange(e.target.value as XpSortOrder)}
                className={classes.filterSelect()}>
                <option value="default">Padrão</option>
                <option value="desc">Maior XP primeiro</option>
                <option value="asc">Menor XP primeiro</option>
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
              placeholder="Buscar missões..."
              value={searchValue}
              onChange={e => onSearchChange(typeof e === 'string' ? e : e.target.value)}
              aria-label="Buscar missões por título"
            />
          </div>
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
