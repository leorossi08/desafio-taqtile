import { fireEvent, render, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { type BoardShortcutHandlers, useBoardShortcuts } from './use-board-shortcuts';

const makeHandlers = (): Required<BoardShortcutHandlers> => ({
  onNewQuest: vi.fn(),
  onFocusSearch: vi.fn(),
  onToggleView: vi.fn(),
  onPomodoro: vi.fn(),
  onTrash: vi.fn(),
  onHelp: vi.fn(),
  onEscape: vi.fn(),
});

describe('useBoardShortcuts', () => {
  it('maps keys to handlers', () => {
    const handlers = makeHandlers();
    renderHook(() => useBoardShortcuts(handlers));

    fireEvent.keyDown(document.body, { key: 'n' });
    fireEvent.keyDown(document.body, { key: '/' });
    fireEvent.keyDown(document.body, { key: 'c' });
    fireEvent.keyDown(document.body, { key: 'P' });
    fireEvent.keyDown(document.body, { key: 't' });
    fireEvent.keyDown(document.body, { key: '?', shiftKey: true });
    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(handlers.onNewQuest).toHaveBeenCalledTimes(1);
    expect(handlers.onFocusSearch).toHaveBeenCalledTimes(1);
    expect(handlers.onToggleView).toHaveBeenCalledTimes(1);
    expect(handlers.onPomodoro).toHaveBeenCalledTimes(1);
    expect(handlers.onTrash).toHaveBeenCalledTimes(1);
    expect(handlers.onHelp).toHaveBeenCalledTimes(1);
    expect(handlers.onEscape).toHaveBeenCalledTimes(1);
  });

  it('prevents the default browser action for handled keys', () => {
    renderHook(() => useBoardShortcuts(makeHandlers()));

    const notPrevented = fireEvent.keyDown(document.body, { key: '/' });

    expect(notPrevented).toBe(false);
  });

  it('is ignored while typing in inputs, textareas and selects', () => {
    const handlers = makeHandlers();
    renderHook(() => useBoardShortcuts(handlers));
    const { container } = render(
      <div>
        <input aria-label="i" />
        <textarea aria-label="t" />
        <select aria-label="s">
          <option>a</option>
        </select>
      </div>,
    );

    for (const selector of ['input', 'textarea', 'select']) {
      const element = container.querySelector(selector) as HTMLElement;
      fireEvent.keyDown(element, { key: 'n' });
      fireEvent.keyDown(element, { key: 'Escape' });
    }

    expect(handlers.onNewQuest).not.toHaveBeenCalled();
    expect(handlers.onEscape).not.toHaveBeenCalled();
  });

  it('ignores modifier combinations and open dialogs', () => {
    const handlers = makeHandlers();
    renderHook(() => useBoardShortcuts(handlers));

    fireEvent.keyDown(document.body, { key: 'n', ctrlKey: true });
    fireEvent.keyDown(document.body, { key: 'n', metaKey: true });
    expect(handlers.onNewQuest).not.toHaveBeenCalled();

    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);
    fireEvent.keyDown(document.body, { key: 'n' });
    dialog.remove();
    expect(handlers.onNewQuest).not.toHaveBeenCalled();
  });

  it('does nothing when disabled and cleans up on unmount', () => {
    const handlers = makeHandlers();
    const disabled = renderHook(() => useBoardShortcuts(handlers, false));
    fireEvent.keyDown(document.body, { key: 'n' });
    expect(handlers.onNewQuest).not.toHaveBeenCalled();
    disabled.unmount();

    const enabled = renderHook(() => useBoardShortcuts(handlers));
    enabled.unmount();
    fireEvent.keyDown(document.body, { key: 'n' });
    expect(handlers.onNewQuest).not.toHaveBeenCalled();
  });
});
