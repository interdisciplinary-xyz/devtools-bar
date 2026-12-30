import { describe, expect, it } from 'vitest';

import {
  DEV_LOCAL_CLIENT_HEADER,
  DEV_LOCAL_CLIENT_TOKEN_ENV,
} from '../protocol.js';
import {
  clientAddress,
  hostnameOfHost,
  isLocalClient,
  markLocalClient,
  setExtraLocalHostnames,
} from './local-client.js';

type FakeRequest = {
  socket: { remoteAddress?: string };
  headers: Record<string, string | undefined>;
};

const request = (
  remoteAddress: string,
  headers: Record<string, string> = {}
): FakeRequest => ({
  socket: { remoteAddress },
  headers: { host: 'localhost:3100', ...headers },
});

describe('dev-server local-client gate', () => {
  it('trusts the socket address on a direct connection', () => {
    expect(isLocalClient(request('127.0.0.1'))).toBe(true);
    expect(isLocalClient(request('::1'))).toBe(true);
    expect(isLocalClient(request('192.168.0.23'))).toBe(false);
  });

  it('behind the loopback proxy, uses the LAST X-Forwarded-For hop', () => {
    // Portless appends the real peer; the last entry is the one it wrote.
    expect(
      clientAddress(request('127.0.0.1', { 'x-forwarded-for': '127.0.0.1' }))
    ).toBe('127.0.0.1');
    expect(
      isLocalClient(request('127.0.0.1', { 'x-forwarded-for': '192.168.0.23' }))
    ).toBe(false);
  });

  it('ignores forged leading hops', () => {
    expect(
      isLocalClient(
        request('127.0.0.1', {
          'x-forwarded-for': '127.0.0.1, 192.168.0.23',
        })
      )
    ).toBe(false);
  });

  it('ignores X-Forwarded-For when the socket itself is not loopback', () => {
    expect(
      clientAddress(request('192.168.0.5', { 'x-forwarded-for': '127.0.0.1' }))
    ).toBe('192.168.0.5');
  });

  it('marks local requests and strips a forged marker from LAN ones', () => {
    const local = request('127.0.0.1');
    markLocalClient(local);
    expect(local.headers[DEV_LOCAL_CLIENT_HEADER]).toBe(
      process.env[DEV_LOCAL_CLIENT_TOKEN_ENV]
    );

    const lan = request('127.0.0.1', {
      'x-forwarded-for': '192.168.0.23',
      [DEV_LOCAL_CLIENT_HEADER]: '1',
    });
    markLocalClient(lan);
    expect(lan.headers[DEV_LOCAL_CLIENT_HEADER]).toBeUndefined();
  });

  it('marks with a random per-process token, never a guessable constant', () => {
    const token = process.env[DEV_LOCAL_CLIENT_TOKEN_ENV];
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    const local = request('::1', { [DEV_LOCAL_CLIENT_HEADER]: '1' });
    markLocalClient(local);
    expect(local.headers[DEV_LOCAL_CLIENT_HEADER]).toBe(token);
  });

  it('strips a forged marker even when it guesses the token format', () => {
    const lan = request('192.168.0.23', {
      [DEV_LOCAL_CLIENT_HEADER]: 'f'.repeat(64),
    });
    markLocalClient(lan);
    expect(lan.headers[DEV_LOCAL_CLIENT_HEADER]).toBeUndefined();
  });

  it('needs a local Host too: a rebound or tunnelled hostname is not this machine', () => {
    // DNS rebinding: the socket is loopback, the Host is the attacker's.
    expect(isLocalClient(request('127.0.0.1', { host: 'evil.com:3100' }))).toBe(
      false
    );
    // A tunnel that connects from 127.0.0.1 without X-Forwarded-For.
    const tunnelled = request('127.0.0.1', { host: 'abc.ngrok.app' });
    markLocalClient(tunnelled);
    expect(tunnelled.headers[DEV_LOCAL_CLIENT_HEADER]).toBeUndefined();
    expect(
      isLocalClient({ socket: { remoteAddress: '127.0.0.1' }, headers: {} })
    ).toBe(false);
    for (const host of [
      'localhost',
      '127.0.0.1:3100',
      '[::1]:3100',
      'myapp.local',
      'app.localhost:1355',
    ]) {
      expect(isLocalClient(request('127.0.0.1', { host }))).toBe(true);
    }
  });

  it('accepts extra local hostnames, and nothing that only resembles one', () => {
    expect(
      isLocalClient(request('127.0.0.1', { host: 'dev.example.com' }))
    ).toBe(false);
    setExtraLocalHostnames(['Dev.Example.com']);
    try {
      expect(
        isLocalClient(request('127.0.0.1', { host: 'dev.example.com:3000' }))
      ).toBe(true);
    } finally {
      setExtraLocalHostnames([]);
    }
    for (const host of [
      'localhost:3000@evil.com',
      '[::1].evil.com',
      'a,b',
      'localhost.evil.com',
    ]) {
      expect(isLocalClient(request('127.0.0.1', { host }))).toBe(false);
    }
    expect(hostnameOfHost('[::1]:3100')).toBe('[::1]');
  });
});
