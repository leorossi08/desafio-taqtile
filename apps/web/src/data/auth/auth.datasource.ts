import { apiRequest } from '@core/http/http-client';
import type { LoginInput, Player, RegisterInput, UpdatePlayerInput } from '@domain/model/player.model';
import { playerSchema } from './auth.schema';

export async function getCurrentPlayer(signal?: AbortSignal): Promise<Player> {
  const response = await apiRequest<unknown>('/player/me', {
    signal,
    skipUnauthorizedHandler: true,
  });
  return playerSchema.parse(response);
}

export async function registerPlayer(input: RegisterInput): Promise<Player> {
  const response = await apiRequest<unknown>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
    skipUnauthorizedHandler: true,
  });
  return playerSchema.parse(response);
}

export async function loginPlayer(input: LoginInput): Promise<Player> {
  const response = await apiRequest<unknown>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
    skipUnauthorizedHandler: true,
  });
  return playerSchema.parse(response);
}

export async function logoutPlayer(): Promise<void> {
  await apiRequest<void>('/auth/logout', {
    method: 'POST',
    skipUnauthorizedHandler: true,
  });
}

export async function updatePlayerProfile(input: UpdatePlayerInput): Promise<Player> {
  const response = await apiRequest<unknown>('/player/me', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return playerSchema.parse(response);
}
