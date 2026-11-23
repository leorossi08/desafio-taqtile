import { ToastProvider, useToast } from '@core/toast/toast.context';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from './toast-viewport.component';

let showToast: ReturnType<typeof useToast>['showToast'];

const Harness = () => {
  showToast = useToast().showToast;
  return <ToastViewport />;
};

const renderViewport = () =>
  render(
    <ToastProvider>
      <Harness />
    </ToastProvider>,
  );

describe('ToastViewport', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('renders a toast message and removes it after the default duration (~6s)', () => {
    renderViewport();
    act(() => {
      showToast({ message: 'Missão salva' });
    });

    expect(screen.getByText('Missão salva')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5900);
    });
    expect(screen.getByText('Missão salva')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByText('Missão salva')).not.toBeInTheDocument();
  });

  it('runs the action callback and dismisses the toast when the action button is clicked', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onAction = vi.fn();
    renderViewport();
    act(() => {
      showToast({ message: 'Missão excluída', actionLabel: 'Desfazer', onAction });
    });

    await user.click(screen.getByRole('button', { name: 'Desfazer' }));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Missão excluída')).not.toBeInTheDocument();
  });

  it('can be dismissed manually and does not render an action button without an action', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderViewport();
    act(() => {
      showToast({ message: 'Olá' });
    });

    expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Dispensar notificação' }));
    expect(screen.queryByText('Olá')).not.toBeInTheDocument();
  });

  it('throws when useToast is used outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ToastViewport />)).toThrow('useToast must be used within a ToastProvider');
    spy.mockRestore();
  });
});
