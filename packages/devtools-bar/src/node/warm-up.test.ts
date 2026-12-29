import type { IncomingMessage, ServerResponse } from 'node:http';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { withDevWarmUp } from './warm-up.js';

const request = (headers: Record<string, string> = {}) =>
  ({ headers }) as unknown as IncomingMessage;
const response = {} as ServerResponse;

describe('dev-server warm-up', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'development');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(['production', 'test', undefined])(
    'installs nothing when NODE_ENV is %s: no hold, /__dev/* is 404',
    (nodeEnv) => {
      vi.stubEnv('NODE_ENV', nodeEnv as string);
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const handler = vi.fn();
      const warmUp = withDevWarmUp(handler, { port: 1, path: '/api/x' });
      // No warm-up was started, yet the request goes straight through.
      warmUp.handler({ headers: {}, url: '/' } as IncomingMessage, response);
      expect(handler).toHaveBeenCalledTimes(1);

      const writeHead = vi.fn(() => ({ end: vi.fn() }));
      warmUp.handler(
        { headers: {}, url: '/__dev/request-log' } as IncomingMessage,
        { writeHead } as unknown as ServerResponse
      );
      expect(writeHead).toHaveBeenCalledWith(404);
      expect(handler).toHaveBeenCalledTimes(1);
      expect(() => warmUp.start()).not.toThrow();
    }
  );

  it('requires the host app to inject the route to compile first', () => {
    const handler = vi.fn();
    expect(() => withDevWarmUp(handler, { port: 3000 } as never)).toThrow(
      TypeError
    );
    expect(() =>
      withDevWarmUp(handler, { port: 3000, path: 'api/pages' })
    ).toThrow(TypeError);
  });

  it('lets the warm-up request itself through immediately', () => {
    const handler = vi.fn();
    const warmUp = withDevWarmUp(handler, { port: 3000, path: '/api/x' });
    warmUp.handler(request({ 'x-dev-warm-up': '1' }), response);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('holds other requests until the warm-up settles, and a failed warm-up releases them', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const handler = vi.fn();
    // Port 1: nothing listens, so the warm-up errors out — the worst case
    // must be "no hold", never a stuck server.
    const warmUp = withDevWarmUp(handler, { port: 1, path: '/api/x' });
    const held = warmUp.handler(request(), response);
    expect(handler).not.toHaveBeenCalled();
    warmUp.start();
    await held;
    expect(handler).toHaveBeenCalledTimes(1);
    warmUp.handler(request(), response);
    expect(handler).toHaveBeenCalledTimes(2);
  });
});
