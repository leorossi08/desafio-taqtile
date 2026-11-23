import { readStoredLocale } from '@core/i18n/i18n.context';
import { extractTraceId, generateRequestId, generateTraceparent, recordTelemetryEvent } from '@core/telemetry/logger';

export const API_BASE_URL = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`;

interface ErrorBody {
  errors?: Array<{ code: string; message: string; uuid?: string }>;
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
  /** Correlates this failure with the server logs (X-Request-ID). */
  requestId?: string;
  traceId?: string;

  constructor(
    message: string,
    code?: string,
    options?: ErrorOptions & { status?: number; requestId?: string; traceId?: string },
  ) {
    super(message, options);
    this.code = code;
    this.status = options?.status;
    this.requestId = options?.requestId;
    this.traceId = options?.traceId;
  }
}

export async function apiRequest<T>(path: string, init?: ApiRequestInit): Promise<T> {
  const { skipUnauthorizedHandler, ...requestInit } = init ?? {};
  const method = requestInit.method ?? 'GET';
  const requestId = generateRequestId();
  const traceparent = generateTraceparent();
  const traceId = extractTraceId(traceparent);
  const startedAt = performance.now();
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestInit,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Request-ID': requestId,
        traceparent,
        'Accept-Language': readStoredLocale(),
        ...requestInit.headers,
      },
    });
  } catch (error) {
    if (requestInit.signal?.aborted) {
      throw error;
    }
    recordTelemetryEvent({ event: 'http.error', method, path, requestId, traceId, reason: 'network' });
    throw new ApiError('Não foi possível conectar ao servidor. Verifique sua conexão.', undefined, {
      cause: error,
      requestId,
      traceId,
    });
  }

  // `headers` can be missing on the minimal Response mocks used by unit tests.
  const serverRequestId = response.headers?.get?.('x-request-id') ?? undefined;
  const serverTraceId = response.headers?.get?.('x-trace-id') ?? undefined;
  const durationMs = Math.round(performance.now() - startedAt);

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedHandler) {
      unauthorizedHandler?.();
    }
    const body: ErrorBody = await response.json().catch(() => ({}));
    const error = body.errors?.[0];
    const correlatedRequestId = serverRequestId ?? error?.uuid ?? requestId;
    const correlatedTraceId = serverTraceId ?? traceId;
    recordTelemetryEvent({
      event: 'http.error',
      method,
      path,
      status: response.status,
      code: error?.code,
      durationMs,
      requestId: correlatedRequestId,
      traceId: correlatedTraceId,
    });
    throw new ApiError(error?.message ?? `A requisição falhou (status ${response.status}).`, error?.code, {
      status: response.status,
      requestId: correlatedRequestId,
      traceId: correlatedTraceId,
    });
  }

  recordTelemetryEvent({
    event: 'http.request',
    method,
    path,
    status: response.status,
    durationMs,
    requestId: serverRequestId ?? requestId,
    traceId: serverTraceId ?? traceId,
  });

  if (response.status === 204 || response.headers?.get('content-length') === '0') {
    return undefined as T;
  }

  return response.json();
}
