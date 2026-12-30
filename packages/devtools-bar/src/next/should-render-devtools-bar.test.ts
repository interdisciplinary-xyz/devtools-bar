import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DEV_LOCAL_CLIENT_HEADER,
  DEV_LOCAL_CLIENT_TOKEN_ENV,
} from '../protocol.js';

const request = vi.hoisted(() => ({
  headers: {} as Record<string, string>,
  cookies: {} as Record<string, string>,
  read: [] as string[],
}));

vi.mock('next/headers', () => ({
  headers: async () => ({
    get: (name: string) => {
      request.read.push(name.toLowerCase());
      return request.headers[name.toLowerCase()] ?? null;
    },
  }),
  cookies: async () => ({
    get: (name: string) =>
      name in request.cookies
        ? { name, value: request.cookies[name] }
        : undefined,
  }),
}));

const { explainDevtoolsBarGate, shouldRenderDevtoolsBar } =
  await import('./should-render-devtools-bar');

const TOKEN = 'c'.repeat(64);

describe('explainDevtoolsBarGate', () => {
  beforeEach(() => {
    request.headers = {};
    request.cookies = {};
    request.read = [];
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('dev-only production build: hidden without reading a header', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    request.headers = { host: 'localhost:3000' };
    await expect(explainDevtoolsBarGate()).resolves.toMatchObject({
      render: false,
    });
    expect(request.read).toEqual([]);
  });

  it('next dev on localhost: shown', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    request.headers = { host: 'localhost:3000' };
    await expect(shouldRenderDevtoolsBar()).resolves.toBe(true);
  });

  it('never reads X-Forwarded-Host', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    request.headers = { host: 'evil.com', 'x-forwarded-host': 'localhost' };
    await expect(
      explainDevtoolsBarGate({ mode: 'dev-or-local-host' })
    ).resolves.toMatchObject({ render: false });
    vi.stubEnv('NODE_ENV', 'development');
    await expect(explainDevtoolsBarGate()).resolves.toMatchObject({
      render: false,
    });
    expect(request.read).not.toContain('x-forwarded-host');
    expect(request.read).toContain('host');
  });

  it("header mode: accepts only the node half's token from process.env", async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv(DEV_LOCAL_CLIENT_TOKEN_ENV, TOKEN);
    request.headers = { host: 'myapp.local', [DEV_LOCAL_CLIENT_HEADER]: TOKEN };
    await expect(
      shouldRenderDevtoolsBar({ localClient: 'header' })
    ).resolves.toBe(true);

    request.headers = { host: 'myapp.local', [DEV_LOCAL_CLIENT_HEADER]: '1' };
    await expect(
      shouldRenderDevtoolsBar({ localClient: 'header' })
    ).resolves.toBe(false);
  });

  it('header mode: no token in process.env → hidden, whatever the header says', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv(DEV_LOCAL_CLIENT_TOKEN_ENV, '');
    request.headers = { host: 'localhost', [DEV_LOCAL_CLIENT_HEADER]: '' };
    await expect(
      shouldRenderDevtoolsBar({ localClient: 'header' })
    ).resolves.toBe(false);
    request.headers = { host: 'localhost', [DEV_LOCAL_CLIENT_HEADER]: '1' };
    await expect(
      shouldRenderDevtoolsBar({ localClient: 'header' })
    ).resolves.toBe(false);
  });

  it('honours the opt-out cookie', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    request.headers = { host: 'localhost' };
    request.cookies = { devtools_bar: 'off' };
    await expect(explainDevtoolsBarGate()).resolves.toMatchObject({
      render: false,
      reason: expect.stringMatching(/opt-out/),
    });
  });
});
