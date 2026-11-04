import { Button } from '@atomic/atm.button';
import { FaIcon } from '@atomic/atm.fa-icon';
import { TextInput } from '@atomic/atm.text-input';
import { H1 } from '@atomic/atm.typography';
import { Col, Row } from '@atomic/obj.grid';
import type { QuestDifficulty } from '@domain/model/quest.model';
import { QUEST_DIFFICULTY_LABEL } from './quest-presentation';

interface QuestBoardHeaderProps {
  onCreateClick: () => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  selectedDifficulties?: QuestDifficulty[];
  onDifficultyToggle?: (difficulty: QuestDifficulty) => void;
}

export const QuestBoardHeader = ({
  onCreateClick,
  searchValue = '',
  onSearchChange,
  selectedDifficulties = [],
  onDifficultyToggle,
}: QuestBoardHeaderProps) => (
  <Row cols={12} className="items-end gap-y-sm">
    <Col sm={6}>
      <span className="font-secondary block text-[12px] tracking-[0.2em]" style={{ color: 'var(--ouro-escuro)' }}>
        TAQTILE · DESAFIO DE ESTÁGIO
      </span>
      <H1 className="font-secondary mt-xs mb-xs text-[40px] leading-[1.05] font-bold tracking-[0.02em]">
        Quadro da Guilda
      </H1>
      {onDifficultyToggle && (
        <div className="flex items-center gap-xs mt-xs">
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
                    ? 'bg-primary border-primary text-fixed-white'
                    : 'bg-neutral-xsoft border-background-strong text-tinta-2 hover:border-primary/50'
                }`}
                aria-pressed={isSelected}>
                {QUEST_DIFFICULTY_LABEL[diff]}
              </button>
            );
          })}
        </div>
      )}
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
      <Button variant="cta" onClick={onCreateClick} className="shrink-0">
        <FaIcon.StepperPlus />
        Nova missão
      </Button>
    </Col>
  </Row>
);
