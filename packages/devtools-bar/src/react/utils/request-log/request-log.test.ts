import { describe, expect, it } from 'vitest';

import { countFailedSince, readCappedClone } from './request-log';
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

describe('readCappedClone', () => {
  const streamOf = (chunks: number, size = 10, endless = false) => {
    let sent = 0;
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (!endless && sent >= chunks) {
          controller.close();
          return;
        }
        sent += 1;
        controller.enqueue(new Uint8Array(size));
      },
      cancel() {
        cancelled = true;
      },
    });
    return {
      response: new Response(body),
      sent: () => sent,
      cancelled: () => cancelled,
    };
  };

  it('returns the whole body under the cap', async () => {
    const { response } = streamOf(3);
    expect((await readCappedClone(response))?.byteLength).toBe(30);
  });

  it('stops at the cap and leaves the size unknown', async () => {
    const { response, sent } = streamOf(0, 10, true);
    expect(await readCappedClone(response, { capBytes: 100 })).toBeNull();
    expect(sent()).toBeLessThan(20);
  });

  it('gives up on a body that never ends', async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      cancel() {
        cancelled = true;
      },
    });
    const response = new Response(body);
    expect(await readCappedClone(response, { timeoutMs: 20 })).toBeNull();
    await response.body?.cancel();
    expect(cancelled).toBe(true);
  });
});
