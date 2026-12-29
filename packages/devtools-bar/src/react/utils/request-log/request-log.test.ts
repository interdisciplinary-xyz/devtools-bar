import { describe, expect, it } from 'vitest';

import { countFailedSince } from './request-log';
import type { RequestLogEntry } from './request-log.constants';

const entry = (
  status: RequestLogEntry['status'],
  startedAt: number
): RequestLogEntry => ({
  id: `b${startedAt}`,
  source: 'browser',
  method: 'GET',
  url: '/api/x',
  page: '/',
  via: null,
  status,
  startedAt,
  durationMs: 1,
  sizeBytes: null,
});

describe('countFailedSince', () => {
  it('counts 4xx, 5xx and network failures, not pending or 2xx/3xx', () => {
    const entries = [
      entry(200, 1),
      entry(304, 2),
      entry(404, 3),
      entry(500, 4),
      entry('failed', 5),
      entry('pending', 6),
    ];
    expect(countFailedSince(entries, 0)).toBe(3);
  });

  it('ignores failures that started before the mark', () => {
    const entries = [entry(500, 10), entry(500, 20), entry('failed', 30)];
    expect(countFailedSince(entries, 20)).toBe(2);
    expect(countFailedSince(entries, 31)).toBe(0);
  });
});
