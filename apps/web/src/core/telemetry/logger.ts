/** Client-side telemetry: correlation ids for the API and an in-memory ring buffer for diagnostics. */

export const MAX_TELEMETRY_ENTRIES = 100;

export interface TelemetryEntry {
  /** e.g. http.request, http.error, sse.status, ui.error */
  event: string;
  timestamp: string;
  [key: string]: unknown;
}

declare global {
  interface Window {
    __QB_TRACE_LOGS__?: TelemetryEntry[];
  }
}

const buffer: TelemetryEntry[] = [];

function randomHex(bytes: number): string {
  const values = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(values);
  } else {
    for (let index = 0; index < bytes; index++) {
      values[index] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(values, value => value.toString(16).padStart(2, '0')).join('');
}

export function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${randomHex(4)}-${randomHex(2)}-${randomHex(2)}-${randomHex(2)}-${randomHex(6)}`;
}

/** W3C Trace Context: `00-<32 hex trace id>-<16 hex span id>-01`. */
export function generateTraceparent(): string {
  return `00-${randomHex(16)}-${randomHex(8)}-01`;
}

export function extractTraceId(traceparent: string): string {
  return traceparent.split('-')[1] ?? '';
}

export function recordTelemetryEvent(entry: { event: string; timestamp?: string; [key: string]: unknown }): void {
  buffer.push({ ...entry, timestamp: entry.timestamp ?? new Date().toISOString() } as TelemetryEntry);
  if (buffer.length > MAX_TELEMETRY_ENTRIES) {
    buffer.splice(0, buffer.length - MAX_TELEMETRY_ENTRIES);
  }
  if (typeof window !== 'undefined') {
    window.__QB_TRACE_LOGS__ = buffer;
  }
}

export function getTelemetryLogs(): TelemetryEntry[] {
  return [...buffer];
}

export function clearTelemetryLogs(): void {
  buffer.length = 0;
}

/** Short reference shown to the user so support can find the request in the server logs. */
export function shortRef(requestId?: string): string | undefined {
  return requestId ? requestId.slice(0, 8) : undefined;
}
