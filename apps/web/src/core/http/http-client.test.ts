import { clearTelemetryLogs, getTelemetryLogs } from '@core/telemetry/logger';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, setUnauthorizedHandler } from './http-client';

function mockFetch(response: Partial<Response>) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

async function rejectionOf(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    return error as ApiError;
  }
  throw new Error('Expected the request to fail');
}

afterEach(() => {
  clearTelemetryLogs();
  setUnauthorizedHandler(null);
  vi.unstubAllGlobals();
});

describe('apiRequest', () => {
  it('returns the parsed body on success with credentials included', async () => {
    mockFetch({ ok: true, status: 200, json: async () => ({ id: 'q_1' }) });

    await expect(apiRequest('/quests/q_1')).resolves.toEqual({ id: 'q_1' });
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/quests\/q_1$/),
      expect.objectContaining({
        credentials: 'include',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }),
    );
  });

  it('returns undefined without parsing JSON on 204 No Content', async () => {
    const json = vi.fn().mockRejectedValue(new SyntaxError('Unexpected end of JSON input'));
    mockFetch({ ok: true, status: 204, json });

    await expect(apiRequest('/quests/q_1', { method: 'DELETE' })).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
  });

  it('invokes unauthorized handler on 401 unless skipped', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    mockFetch({
      ok: false,
      status: 401,
      json: async () => ({ errors: [{ code: 'AUTH_02', message: 'Sessão expirada ou não autenticada.' }] }),
    });

    await rejectionOf(apiRequest('/quests', { skipUnauthorizedHandler: true }));
    expect(onUnauthorized).not.toHaveBeenCalled();

    const error = await rejectionOf(apiRequest('/quests'));
    expect(error.status).toBe(401);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('throws an ApiError keeping the original failure as cause when the server is unreachable', async () => {
    const networkError = new TypeError('Failed to fetch');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(networkError));

    const error = await rejectionOf(apiRequest('/quests'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('Não foi possível conectar ao servidor. Verifique sua conexão.');
    expect(error.cause).toBe(networkError);
  });

  it('rethrows an abort untouched instead of wrapping it in an ApiError', async () => {
    const controller = new AbortController();
    const abortError = new DOMException('The operation was aborted.', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));
    controller.abort();

    const error = await rejectionOf(apiRequest('/quests', { signal: controller.signal }));

    expect(error).toBe(abortError);
  });

  it('throws the first API error with its message and code', async () => {
    mockFetch({
      ok: false,
      status: 404,
      json: async () => ({ errors: [{ code: 'QST_01', message: 'Missão não encontrada.' }] }),
    });

    const error = await rejectionOf(apiRequest('/quests/q_missing'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('Missão não encontrada.');
    expect(error.code).toBe('QST_01');
  });

  it('falls back to a status message when the error body is not JSON', async () => {
    mockFetch({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
    });

    const error = await rejectionOf(apiRequest('/quests'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('A requisição falhou (status 502).');
    expect(error.code).toBeUndefined();
  });

  it('falls back to a status message when the error body has no errors', async () => {
    mockFetch({ ok: false, status: 500, json: async () => ({}) });

    const error = await rejectionOf(apiRequest('/quests'));

    expect(error.message).toBe('A requisição falhou (status 500).');
  });

  it('sends X-Request-ID and a W3C traceparent while keeping the JSON content type', async () => {
    mockFetch({ ok: true, status: 200, json: async () => ({}) });

    await apiRequest('/quests');

    const init = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers['Content-Type']).toBe('application/json');
    expect(headers['X-Request-ID']).toMatch(/^[0-9a-f-]{36}$/);
    expect(headers.traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
  });

  it('lets callers override headers', async () => {
    mockFetch({ ok: true, status: 200, json: async () => ({}) });

    await apiRequest('/quests', { headers: { 'X-Request-ID': 'custom' } });

    const init = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)['X-Request-ID']).toBe('custom');
  });

  it('attaches the server request and trace ids to the ApiError and records it', async () => {
    mockFetch({
      ok: false,
      status: 404,
      headers: new Headers({ 'x-request-id': 'srv-req', 'x-trace-id': 'srv-trace' }),
      json: async () => ({ errors: [{ code: 'QST_01', message: 'Missão não encontrada.', uuid: 'body-uuid' }] }),
    });

    const error = await rejectionOf(apiRequest('/quests/q_x'));

    expect(error.requestId).toBe('srv-req');
    expect(error.traceId).toBe('srv-trace');
    expect(getTelemetryLogs().at(-1)).toMatchObject({
      event: 'http.error',
      status: 404,
      code: 'QST_01',
      requestId: 'srv-req',
      path: '/quests/q_x',
    });
  });

  it('falls back to the error body uuid, then to the generated request id, when headers are unavailable', async () => {
    mockFetch({
      ok: false,
      status: 500,
      json: async () => ({ errors: [{ code: 'GLB_01', message: 'x', uuid: 'body-uuid' }] }),
    });
    expect((await rejectionOf(apiRequest('/quests'))).requestId).toBe('body-uuid');

    mockFetch({ ok: false, status: 500, json: async () => ({}) });
    const error = await rejectionOf(apiRequest('/quests'));
    expect(error.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(error.traceId).toMatch(/^[0-9a-f]{32}$/);
  });

  it('records successful requests and network failures', async () => {
    mockFetch({ ok: true, status: 200, json: async () => ({}) });
    await apiRequest('/quests');
    expect(getTelemetryLogs().at(-1)).toMatchObject({ event: 'http.request', status: 200, method: 'GET' });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const error = await rejectionOf(apiRequest('/quests', { method: 'POST' }));
    expect(getTelemetryLogs().at(-1)).toMatchObject({ event: 'http.error', reason: 'network', method: 'POST' });
    expect(error.requestId).toBeDefined();
  });

  it('sends the active language in Accept-Language', async () => {
    mockFetch({ ok: true, status: 200, json: async () => ({}) });
    await apiRequest('/quests');
    const first = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect((first.headers as Record<string, string>)['Accept-Language']).toBe('pt-BR');

    localStorage.setItem('qb:locale', 'en-US');
    mockFetch({ ok: true, status: 200, json: async () => ({}) });
    await apiRequest('/quests');
    const second = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    expect((second.headers as Record<string, string>)['Accept-Language']).toBe('en-US');
    localStorage.removeItem('qb:locale');
  });
});
