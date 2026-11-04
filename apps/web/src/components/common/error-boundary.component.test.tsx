import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './error-boundary.component';

const ProblemChild = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Falha catastrófica no feitiço!');
  }
  return <div>Tudo pacífico no reino</div>;
};

describe('ErrorBoundary', () => {
  it('renders children when there is no error', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Tudo pacífico no reino')).toBeInTheDocument();
  });

  it('catches render error and displays fallback alert with message and retry button', async () => {
    const user = userEvent.setup();
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const TestApp = () => {
      const [shouldThrow, setShouldThrow] = useState(true);
      return (
        <ErrorBoundary onReset={() => setShouldThrow(false)}>
          <ProblemChild shouldThrow={shouldThrow} />
        </ErrorBoundary>
      );
    };

    render(<TestApp />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Algo deu errado na Guilda')).toBeInTheDocument();
    expect(screen.getByText('Falha catastrófica no feitiço!')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(screen.getByText('Tudo pacífico no reino')).toBeInTheDocument();

    consoleSpy.mockRestore();
  });
});
