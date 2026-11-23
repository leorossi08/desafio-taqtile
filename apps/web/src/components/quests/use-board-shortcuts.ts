import { useEffect, useRef } from 'react';

export interface BoardShortcutHandlers {
  onNewQuest?: () => void;
  onFocusSearch?: () => void;
  onToggleView?: () => void;
  onPomodoro?: () => void;
  onTrash?: () => void;
  onHelp?: () => void;
  onEscape?: () => void;
}

export type ShortcutId = 'newQuest' | 'search' | 'toggleView' | 'pomodoro' | 'trash' | 'help' | 'escape';

export const BOARD_SHORTCUTS: Array<{ keys: string; id: ShortcutId }> = [
  { keys: 'N', id: 'newQuest' },
  { keys: '/', id: 'search' },
  { keys: 'C', id: 'toggleView' },
  { keys: 'P', id: 'pomodoro' },
  { keys: 'T', id: 'trash' },
  { keys: '?', id: 'help' },
  { keys: 'Esc', id: 'escape' },
];

const isTypingTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
};

/**
 * Global keyboard shortcuts. Ignored while typing in a field, with modifier keys held,
 * or while a modal/drawer is open (those handle their own keys, e.g. Esc).
 */
export function useBoardShortcuts(handlers: BoardShortcutHandlers, enabled = true): void {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      const current = handlersRef.current;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const actions: Record<string, (() => void) | undefined> = {
        n: current.onNewQuest,
        '/': current.onFocusSearch,
        c: current.onToggleView,
        p: current.onPomodoro,
        t: current.onTrash,
        '?': current.onHelp,
        Escape: current.onEscape,
      };
      const action = actions[key];
      if (action) {
        event.preventDefault();
        action();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
