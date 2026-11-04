import { Button } from '@atomic/atm.button';
import { FaIcon } from '@atomic/atm.fa-icon';
import { TextInput } from '@atomic/atm.text-input';
import { H1 } from '@atomic/atm.typography';
import { Col, Row } from '@atomic/obj.grid';
import type { QuestDifficulty } from '@domain/model/quest.model';
import { RiMoonLine, RiSunLine } from 'react-icons/ri';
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
}: QuestBoardHeaderProps) => (
  <Row cols={12} className="items-end gap-y-sm">
    <Col sm={6}>
      <span className="font-secondary block text-[12px] tracking-[0.2em]" style={{ color: 'var(--ouro-escuro)' }}>
        TAQTILE · DESAFIO DE ESTÁGIO
      </span>
      <H1 className="font-secondary mt-xs mb-xs text-[40px] leading-[1.05] font-bold tracking-[0.02em]">
        Quadro da Guilda
      </H1>
      <div className="flex flex-wrap items-center gap-md mt-xs">
        {onDifficultyToggle && (
          <div className="flex items-center gap-xs">
            <span className="text-xs text-tinta-2 font-semibold">Dificuldade:</span>
            {(['easy', 'normal', 'high'] as const).map(diff => {
              const isSelected = selectedDifficulties.includes(diff);
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => onDifficultyToggle(diff)}
                  className={`rounded-full px-sm py-[2px] text-xs font-semibold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary border-primary text-fixed-white dark:text-fixed-black dark:font-bold'
                      : 'bg-neutral-xsoft border-background-strong text-tinta-2 hover:border-primary/50'
                  }`}
                  aria-pressed={isSelected}>
                  {QUEST_DIFFICULTY_LABEL[diff]}
                </button>
              );
            })}
          </div>
        )}
        {onXpSortChange && (
          <div className="flex items-center gap-xs">
            <label htmlFor="xp-sort-select" className="text-xs text-tinta-2 font-semibold">
              XP:
            </label>
            <select
              id="xp-sort-select"
              aria-label="Ordenar por XP"
              value={xpSort}
              onChange={e => onXpSortChange(e.target.value as XpSortOrder)}
              className="rounded-full border border-background-strong bg-neutral-xsoft px-sm py-[2px] text-xs font-semibold text-tinta-2 hover:border-primary/50 focus:border-primary focus:outline-none cursor-pointer">
              <option value="default">Padrão</option>
              <option value="desc">Maior XP primeiro</option>
              <option value="asc">Menor XP primeiro</option>
            </select>
          </div>
        )}
        {onTagChange && availableTags && availableTags.length > 0 && (
          <div className="flex items-center gap-xs">
            <label htmlFor="tag-filter-select" className="text-xs text-tinta-2 font-semibold">
              Tag:
            </label>
            <select
              id="tag-filter-select"
              aria-label="Filtrar por tag"
              value={selectedTag}
              onChange={e => onTagChange(e.target.value)}
              className="rounded-full border border-background-strong bg-neutral-xsoft px-sm py-[2px] text-xs font-semibold text-tinta-2 hover:border-primary/50 focus:border-primary focus:outline-none cursor-pointer">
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
    <Col sm={6} className="flex items-center justify-end gap-sm">
      {onSearchChange && (
        <div className="w-[220px]">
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
          className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-background-strong bg-neutral-xsoft text-tinta-2 hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer transition-colors">
          {isDark ? <RiSunLine className="h-5 w-5" /> : <RiMoonLine className="h-5 w-5" />}
        </button>
      )}
      <Button variant="cta" onClick={onCreateClick} className="shrink-0">
        <FaIcon.StepperPlus />
        Nova missão
      </Button>
    </Col>
  </Row>
);
