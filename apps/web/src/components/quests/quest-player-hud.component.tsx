import type { Quest } from '@domain/model/quest.model';
import { calculatePlayerProgress, getLevelTitle } from './quest-presentation';

interface QuestPlayerHudProps {
  quests?: Quest[];
}

export const QuestPlayerHud = ({ quests = [] }: QuestPlayerHudProps) => {
  const { level, currentLevelXp, progressPercent } = calculatePlayerProgress(quests);
  const title = getLevelTitle(level);

  return (
    <div
      className="flex flex-wrap items-center gap-x-[28px] gap-y-[20px] rounded-[6px] border px-[22px] py-[16px]"
      style={{
        background: 'var(--ficha-fundo, var(--color-neutral-strong))',
        borderColor: 'var(--color-primary-strong)',
        color: 'var(--ficha-texto)',
        boxShadow:
          'inset 0 0 0 4px var(--ficha-fundo, var(--color-neutral-strong)), inset 0 0 0 5px var(--ficha-borda)',
      }}>
      <div className="flex items-center gap-[14px]">
        <div
          className="font-secondary flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 text-[18px] font-bold"
          style={{
            background: 'var(--color-cta-medium)',
            borderColor: 'var(--color-primary-medium)',
            color: 'var(--avatar-texto)',
          }}>
          {title.charAt(0)}
        </div>
        <div>
          <div className="font-secondary text-[19px] font-bold" style={{ color: 'var(--ficha-nome)' }}>
            {title}
          </div>
          <div className="text-[15px] italic" style={{ color: 'var(--ficha-apoio)' }}>
            {title} da Guilda Taqtile · Nível {level}
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-[6px]">
        <div className="flex justify-between text-[15px]" style={{ color: 'var(--ficha-xp-rotulo)' }}>
          <span>Experiência</span>
          <span className="font-secondary text-[13px]" style={{ color: 'var(--color-primary-soft)' }}>
            {currentLevelXp} / 100 XP
          </span>
        </div>
        <div
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
          role="progressbar"
          aria-label="Experiência até o próximo nível"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={currentLevelXp}
          className="h-[12px] overflow-hidden rounded-[6px] border"
          style={{ background: 'var(--ficha-xp-trilho)', borderColor: 'var(--ficha-borda)' }}>
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${progressPercent}%`, background: 'var(--color-primary-medium)' }}
          />
        </div>
      </div>
    </div>
  );
};
