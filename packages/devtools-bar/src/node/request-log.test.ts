import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  DEV_LOCAL_CLIENT_HEADER,
  DEV_LOCAL_CLIENT_TOKEN_ENV,
  DEV_REQUEST_LOG_PATH,
} from '../protocol.js';
import { isPagePath, withDevRequestLog } from './request-log.js';

type Handler = Parameters<typeof withDevRequestLog>[0];

/** A real server around `withDevRequestLog`; records what the app handler saw. */
async function serve(
  nodeEnv: string | undefined,
  record: string = DEV_LOCAL_CLIENT_HEADER
) {
  vi.stubEnv('NODE_ENV', nodeEnv as string);
  const seen: Array<string | string[] | undefined> = [];
  const app: Handler = (req, res) => {
    seen.push(req.headers[record]);
    res.writeHead(200).end('app');
  };
  const server = http.createServer(
    withDevRequestLog(app, { port: 0, appDir: '/nonexistent' })
  );
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const get = (path: string, headers: Record<string, string> = {}) =>
    new Promise<{ status: number; body: string }>((resolve, reject) => {
      http
        .get({ host: '127.0.0.1', port, path, headers }, (res) => {
          let body = '';
          res.setEncoding('utf8');
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => resolve({ status: res.statusCode ?? 0, body }));
        })
        .on('error', reject);
    });
  const close = () =>
    new Promise<void>((resolve) => server.close(() => resolve()));
  return { get, seen, close };
}

// A LAN device behind the loopback proxy (Portless `--lan`): it appends the peer.
const LAN = { 'x-forwarded-for': '192.168.0.23' };

describe('withDevRequestLog', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(['production', 'test', undefined])(
    'NODE_ENV=%s: installs nothing, /__dev/* is 404, the app still runs',
    async (nodeEnv) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const fetchBefore = globalThis.fetch;
      const s = await serve(nodeEnv);
      try {
        expect(globalThis.fetch).toBe(fetchBefore);
        expect((await s.get(DEV_REQUEST_LOG_PATH)).status).toBe(404);
        expect((await s.get('/__dev/routes')).status).toBe(404);
        // Not marked local either: there is no dev bar to show.
        expect(await s.get('/', { [DEV_LOCAL_CLIENT_HEADER]: '1' })).toEqual({
          status: 200,
          body: 'app',
        });
        expect(s.seen).toEqual([undefined]);
      } finally {
        await s.close();
      }
    }
  );

  it('development: 200 with the log for a local client', async () => {
    const s = await serve('development');
    try {
      const res = await s.get(`${DEV_REQUEST_LOG_PATH}?since=0`);
      expect(res.status).toBe(200);
      expect(JSON.parse(res.body)).toMatchObject({
        entries: expect.any(Array),
      });
    } finally {
      await s.close();
    }
  });

  it('development: 404 for a non-local client', async () => {
    const s = await serve('development');
    try {
      expect((await s.get(DEV_REQUEST_LOG_PATH, LAN)).status).toBe(404);
      expect((await s.get('/__dev/routes', LAN)).status).toBe(404);
    } finally {
      await s.close();
    }
  });

  it('development: 404 from this machine under a foreign Host or a cross-site fetch', async () => {
    const s = await serve('development');
    try {
      // DNS rebinding: loopback socket, the attacking page's own hostname.
      expect(
        (await s.get(DEV_REQUEST_LOG_PATH, { host: 'evil.com:3100' })).status
      ).toBe(404);
      expect((await s.get('/__dev/routes', { host: 'evil.com' })).status).toBe(
        404
      );
      expect(
        (await s.get(DEV_REQUEST_LOG_PATH, { 'sec-fetch-site': 'cross-site' }))
          .status
      ).toBe(404);
      expect(
        (await s.get(DEV_REQUEST_LOG_PATH, { 'sec-fetch-site': 'same-origin' }))
          .status
      ).toBe(200);
    } finally {
      await s.close();
    }
  });

  it('development: strips a forged mark and marks local requests with the token', async () => {
    const s = await serve('development');
    try {
      await s.get('/', { ...LAN, [DEV_LOCAL_CLIENT_HEADER]: '1' });
      await s.get('/', { [DEV_LOCAL_CLIENT_HEADER]: '1' });
      const token = process.env[DEV_LOCAL_CLIENT_TOKEN_ENV];
      expect(token).toMatch(/^[0-9a-f]{64}$/);
      expect(s.seen).toEqual([undefined, token]);
    } finally {
      await s.close();
    }
  });

  it('development: drops x-dev-page from a non-local client, keeps it for a local one', async () => {
    const s = await serve('development', 'x-dev-page');
    try {
      await s.get('/api/x', { ...LAN, 'x-dev-page': '//evil.example/phish' });
      await s.get('/api/x', { 'x-dev-page': '/about' });
      expect(s.seen).toEqual([undefined, '/about']);
    } finally {
      await s.close();
    }
  });
});

describe('isPagePath', () => {
  it('accepts a single-slash path only', () => {
    expect(isPagePath('/about')).toBe(true);
    expect(isPagePath('//evil.example/x')).toBe(false);
    expect(isPagePath('/\\evil.example')).toBe(false);
    expect(isPagePath('https://evil.example/')).toBe(false);
    expect(isPagePath(undefined)).toBe(false);
  });
});
