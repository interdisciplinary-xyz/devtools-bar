import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  checkLink,
  clearLinkStatusCache,
  isCheckableHref,
  linkStatusFromHttp,
} from './link-status';

describe('linkStatusFromHttp', () => {
  it('calls only 404 and 410 missing', () => {
    expect(linkStatusFromHttp(404)).toBe('missing');
    expect(linkStatusFromHttp(410)).toBe('missing');
    for (const status of [200, 204, 301, 307, 401, 403, 405, 500]) {
      expect(linkStatusFromHttp(status)).toBe('ok');
    }
  });
});

describe('isCheckableHref', () => {
  it('checks this origin only', () => {
    const origin = 'http://localhost:3000';
    expect(isCheckableHref('/admin', origin)).toBe(true);
    expect(isCheckableHref('http://localhost:3000/x', origin)).toBe(true);
    expect(isCheckableHref('https://example.com/', origin)).toBe(false);
    expect(isCheckableHref('http://localhost:4000/x', origin)).toBe(false);
  });
});

describe('checkLink', () => {
  beforeEach(clearLinkStatusCache);

  it('asks once per href with HEAD, and maps the answer', async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 404 }));
    expect(await checkLink('/gone', fetchImpl)).toBe('missing');
    expect(await checkLink('/gone', fetchImpl)).toBe('missing');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      '/gone',
      expect.objectContaining({ method: 'HEAD' })
    );
  });

  it('is unknown when the request fails', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('offline');
    });
    expect(await checkLink('/x', fetchImpl)).toBe('unknown');
  });
});
