import { style } from './quest-card-skeleton.component.style';

export const QuestCardSkeleton = () => {
  const classes = style();

  return (
    <output aria-label="Carregando missão" className={classes.card()}>
      <div className={classes.header()}>
        <div className={classes.titleBar()} />
        <div className={classes.iconBar()} />
      </div>
      <div className={classes.body()}>
        <div className={classes.lineFull()} />
        <div className={classes.lineShort()} />
      </div>
      <div className={classes.footer()}>
        <div className={classes.xpBar()} />
        <div className={classes.dateBar()} />
      </div>
    </output>
  );
};
