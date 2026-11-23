import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_TELEMETRY_ENTRIES,
  clearTelemetryLogs,
  extractTraceId,
  generateRequestId,
  generateTraceparent,
  getTelemetryLogs,
  recordTelemetryEvent,
  shortRef,
} from './logger';

beforeEach(() => clearTelemetryLogs());

describe('telemetry logger', () => {
  it('generates unique request ids', () => {
    const ids = new Set(Array.from({ length: 20 }, () => generateRequestId()));

    expect(ids.size).toBe(20);
    expect([...ids][0]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('generates a W3C traceparent and extracts its trace id', () => {
    const traceparent = generateTraceparent();

    expect(traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
    expect(extractTraceId(traceparent)).toHaveLength(32);
    expect(generateTraceparent()).not.toBe(traceparent);
  });

  it('records events with a timestamp and exposes them on window.__QB_TRACE_LOGS__', () => {
    recordTelemetryEvent({ event: 'http.request', path: '/quests', status: 200 });

    const [entry] = getTelemetryLogs();
    expect(entry).toMatchObject({ event: 'http.request', path: '/quests', status: 200 });
    expect(new Date(entry.timestamp).getTime()).not.toBeNaN();
    expect(window.__QB_TRACE_LOGS__).toHaveLength(1);
  });

  it('keeps only the most recent 100 entries (ring buffer)', () => {
    for (let index = 0; index < MAX_TELEMETRY_ENTRIES + 25; index++) {
      recordTelemetryEvent({ event: 'tick', index });
    }

    const logs = getTelemetryLogs();
    expect(logs).toHaveLength(MAX_TELEMETRY_ENTRIES);
    expect(logs[0].index).toBe(25);
    expect(logs.at(-1)?.index).toBe(MAX_TELEMETRY_ENTRIES + 24);
  });

  it('returns a copy and can be cleared', () => {
    recordTelemetryEvent({ event: 'a' });
    getTelemetryLogs().pop();
    expect(getTelemetryLogs()).toHaveLength(1);

    clearTelemetryLogs();
    expect(getTelemetryLogs()).toEqual([]);
  });

  it('shortens request ids for display', () => {
    expect(shortRef('4bf92f35-77b3-4da6-a3ce-929d0e0e4736')).toBe('4bf92f35');
    expect(shortRef(undefined)).toBeUndefined();
  });
});
