import { setUnauthorizedHandler } from '@core/http/http-client';
import {
  getCurrentPlayer,
  loginPlayer,
  logoutPlayer,
  registerPlayer,
  updatePlayerProfile,
} from '@data/auth/auth.datasource';
import type { LoginInput, Player, RegisterInput, UpdatePlayerInput } from '@domain/model/player.model';
import { type ReactNode, createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface AuthContextValue {
  player: Player | null;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<Player>;
  register: (input: RegisterInput) => Promise<Player>;
  logout: () => Promise<void>;
  updateProfile: (input: UpdatePlayerInput) => Promise<Player>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [player, setPlayer] = useState<Player | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setPlayer(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentPlayer(controller.signal)
      .then(current => {
        if (!controller.signal.aborted) {
          setPlayer(current);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setPlayer(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const login = useCallback(async (input: LoginInput): Promise<Player> => {
    const loggedIn = await loginPlayer(input);
    setPlayer(loggedIn);
    return loggedIn;
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<Player> => {
    const created = await registerPlayer(input);
    setPlayer(created);
    return created;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutPlayer();
    } finally {
      setPlayer(null);
    }
  }, []);

  const updateProfile = useCallback(async (input: UpdatePlayerInput): Promise<Player> => {
    const updated = await updatePlayerProfile(input);
    setPlayer(updated);
    return updated;
  }, []);

  return (
    <AuthContext.Provider value={{ player, isLoading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
