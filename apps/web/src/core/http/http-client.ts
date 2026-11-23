export const API_BASE_URL = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`;

interface ErrorBody {
  errors?: Array<{ code: string; message: string }>;
}

export interface ApiRequestInit extends RequestInit {
  skipUnauthorizedHandler?: boolean;
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  code?: string;
  status?: number;

  constructor(message: string, code?: string, options?: ErrorOptions & { status?: number }) {
    super(message, options);
    this.code = code;
    this.status = options?.status;
  }
}

export async function apiRequest<T>(path: string, init?: ApiRequestInit): Promise<T> {
  const { skipUnauthorizedHandler, ...requestInit } = init ?? {};
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestInit,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...requestInit.headers },
    });
  } catch (error) {
    if (requestInit.signal?.aborted) {
      throw error;
    }
    throw new ApiError('Não foi possível conectar ao servidor. Verifique sua conexão.', undefined, { cause: error });
  }

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedHandler) {
      unauthorizedHandler?.();
    }
    const body: ErrorBody = await response.json().catch(() => ({}));
    const error = body.errors?.[0];
    throw new ApiError(error?.message ?? `A requisição falhou (status ${response.status}).`, error?.code, {
      status: response.status,
    });
  }

  if (response.status === 204 || response.headers?.get('content-length') === '0') {
    return undefined as T;
  }

  return response.json();
}
