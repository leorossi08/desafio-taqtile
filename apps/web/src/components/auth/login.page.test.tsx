import { AuthProvider } from '@core/auth/auth.context';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from './login.page';

const PLAYER = {
  id: 'p_1',
  email: 'hero@guilda.dev',
  displayName: 'Aldric',
  avatarIcon: 'shield',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Quadro da Guilda Home</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ errors: [{ code: 'AUTH_02', message: 'Não autenticado' }] }),
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('LoginPage', () => {
  it('validates empty fields before submitting', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(screen.getByText('Informe seu e-mail.')).toBeInTheDocument();
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument();
  });

  it('logs in and navigates to home on success', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ errors: [{ code: 'AUTH_02', message: 'Não autenticado' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => PLAYER,
      });
    vi.stubGlobal('fetch', fetchMock);

    renderLogin();

    await user.type(screen.getByLabelText('E-mail'), 'hero@guilda.dev');
    await user.type(screen.getByLabelText('Senha'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(screen.getByText('Quadro da Guilda Home')).toBeInTheDocument();
    });
  });

  it('displays API error message on invalid credentials', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ errors: [{ code: 'AUTH_02', message: 'Não autenticado' }] }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ errors: [{ code: 'AUTH_01', message: 'E-mail ou senha inválidos.' }] }),
      });
    vi.stubGlobal('fetch', fetchMock);

    renderLogin();

    await user.type(screen.getByLabelText('E-mail'), 'hero@guilda.dev');
    await user.type(screen.getByLabelText('Senha'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.');
  });
});
