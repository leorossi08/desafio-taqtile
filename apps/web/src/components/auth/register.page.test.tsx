import { AuthProvider } from '@core/auth/auth.context';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RegisterPage } from './register.page';

const PLAYER = {
  id: 'p_1',
  email: 'lyra@guilda.dev',
  displayName: 'Lyra',
  avatarIcon: 'crown',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <AuthProvider>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<div>Quadro da Guilda Home</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('RegisterPage', () => {
  it('validates hero name, email, and minimum password length', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ errors: [] }),
      }),
    );

    renderRegister();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(screen.getByText('Informe o nome do herói.')).toBeInTheDocument();
    expect(screen.getByText('Informe seu e-mail.')).toBeInTheDocument();
    expect(screen.getByText('A senha deve ter pelo menos 6 caracteres.')).toBeInTheDocument();
  });

  it('registers with chosen avatar icon and redirects home', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ errors: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => PLAYER,
      });
    vi.stubGlobal('fetch', fetchMock);

    renderRegister();

    await user.type(screen.getByLabelText('Nome do herói'), 'Lyra');
    await user.type(screen.getByLabelText('E-mail'), 'lyra@guilda.dev');
    await user.type(screen.getByLabelText('Senha'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Coroa' }));
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    await waitFor(() => {
      expect(screen.getByText('Quadro da Guilda Home')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/api\/v1\/auth\/register$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          displayName: 'Lyra',
          email: 'lyra@guilda.dev',
          password: 'password123',
          avatarIcon: 'crown',
        }),
      }),
    );
  });
});
