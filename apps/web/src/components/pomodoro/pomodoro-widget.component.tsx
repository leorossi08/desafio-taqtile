import { type PomodoroDurations, POMODORO_MODE_LABEL, formatClock, usePomodoro } from '@core/pomodoro/pomodoro.context';
import type { PomodoroMode } from '@domain/model/pomodoro.model';
import { usePomodoroQuestOptions } from '@domain/quests/use-pomodoro-quest-options.use-case';
import { useState } from 'react';

interface DurationFieldProps {
  label: string;
  minutes: number;
  onCommit: (minutes: number) => void;
}

/** Keeps the raw text while typing (so the field can be emptied) and only commits valid 1–180 values. */
const DurationField = ({ label, minutes, onCommit }: DurationFieldProps) => {
  const [text, setText] = useState(String(minutes));

  return (
    <label className="qb-pomodoro__field">
      {label}
      <input
        className="qb-input"
        type="number"
        min={1}
        max={180}
        value={text}
        onChange={event => {
          setText(event.target.value);
          const parsed = Math.floor(Number(event.target.value));
          if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 180) {
            onCommit(parsed);
          }
        }}
        onBlur={() => setText(String(minutes))}
      />
    </label>
  );
};

const MODES: PomodoroMode[] = ['work', 'short_break', 'long_break'];

export const PomodoroWidget = () => {
  const pomodoro = usePomodoro();
  const [showSettings, setShowSettings] = useState(false);
  const options = usePomodoroQuestOptions(pomodoro.isExpanded);
  const clock = formatClock(pomodoro.remainingSeconds);
  const isRunning = pomodoro.status === 'running';

  if (!pomodoro.isExpanded) {
    return (
      <button
        type="button"
        className={`qb-pomodoro-pill ${isRunning ? 'qb-pomodoro-pill--running' : ''}`}
        aria-label={`Abrir Pomodoro, ${clock} restantes`}
        onClick={() => pomodoro.setExpanded(true)}>
        🍅 {clock}
      </button>
    );
  }

  const linked = pomodoro.linkedQuest;
  const selectable = linked && !options.some(quest => quest.id === linked.id) ? [linked, ...options] : options;

  return (
    <section className="qb-pomodoro" aria-label="Pomodoro">
      <div className="qb-pomodoro__header">
        <strong>🍅 Pomodoro</strong>
        <div className="qb-pomodoro__header-actions">
          <button
            type="button"
            className="qb-pomodoro__icon-button"
            aria-pressed={pomodoro.isMuted}
            aria-label={pomodoro.isMuted ? 'Ativar som' : 'Silenciar som'}
            onClick={pomodoro.toggleMute}>
            {pomodoro.isMuted ? '🔇' : '🔔'}
          </button>
          <button
            type="button"
            className="qb-pomodoro__icon-button"
            aria-label="Minimizar Pomodoro"
            onClick={() => pomodoro.setExpanded(false)}>
            −
          </button>
        </div>
      </div>

      <div className="qb-pomodoro__modes">
        {MODES.map(mode => (
          <button
            key={mode}
            type="button"
            aria-pressed={pomodoro.mode === mode}
            className={`qb-pomodoro__mode ${pomodoro.mode === mode ? 'qb-pomodoro__mode--active' : ''}`}
            onClick={() => pomodoro.selectMode(mode)}>
            {POMODORO_MODE_LABEL[mode]}
          </button>
        ))}
      </div>

      <output className="qb-pomodoro__clock" aria-label="Tempo restante">
        {clock}
      </output>

      <div className="qb-pomodoro__controls">
        {isRunning ? (
          <button type="button" className="qb-btn" onClick={pomodoro.pause}>
            Pausar
          </button>
        ) : (
          <button type="button" className="qb-btn qb-btn--primary" onClick={pomodoro.start}>
            {pomodoro.status === 'paused' ? 'Retomar' : 'Iniciar'}
          </button>
        )}
        <button type="button" className="qb-btn" onClick={pomodoro.reset}>
          Reiniciar
        </button>
        <button type="button" className="qb-btn" onClick={pomodoro.skip}>
          Pular
        </button>
      </div>

      <label className="qb-pomodoro__field">
        Missão em foco
        <select
          className="qb-input"
          value={linked?.id ?? ''}
          onChange={event => {
            const quest = selectable.find(item => item.id === event.target.value);
            pomodoro.linkQuest(quest ? { id: quest.id, title: quest.title } : null);
          }}>
          <option value="">Sem missão vinculada</option>
          {selectable.map(quest => (
            <option key={quest.id} value={quest.id}>
              {quest.title}
            </option>
          ))}
        </select>
      </label>

      <p className="qb-pomodoro__cycles">Ciclos de foco nesta sessão: {pomodoro.completedFocusCycles}</p>

      <button
        type="button"
        className="qb-pomodoro__settings-toggle"
        aria-expanded={showSettings}
        onClick={() => setShowSettings(value => !value)}>
        Durações
      </button>
      {showSettings && (
        <div className="qb-pomodoro__settings">
          {MODES.map(mode => (
            <DurationField
              key={mode}
              label={`${POMODORO_MODE_LABEL[mode]} (min)`}
              minutes={pomodoro.durations[mode]}
              onCommit={minutes =>
                pomodoro.setDurations({ ...pomodoro.durations, [mode]: minutes } as PomodoroDurations)
              }
            />
          ))}
        </div>
      )}
    </section>
  );
};
