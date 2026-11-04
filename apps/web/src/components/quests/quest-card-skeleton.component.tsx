export const QuestCardSkeleton = () => (
  <output
    aria-label="Carregando missão"
    className="border-background-strong block flex-col gap-sm rounded-[6px] border p-[16px] animate-pulse"
    style={{ background: 'var(--color-neutral-xxsoft)' }}>
    <div className="flex items-center justify-between">
      <div className="h-5 w-3/4 rounded bg-neutral-soft/30" />
      <div className="h-4 w-4 rounded bg-neutral-soft/30" />
    </div>
    <div className="space-y-2 my-xs">
      <div className="h-3.5 w-full rounded bg-neutral-soft/20" />
      <div className="h-3.5 w-2/3 rounded bg-neutral-soft/20" />
    </div>
    <div className="flex items-center justify-between pt-sm">
      <div className="h-4 w-16 rounded bg-neutral-soft/30" />
      <div className="h-4 w-24 rounded bg-neutral-soft/30" />
    </div>
  </output>
);
