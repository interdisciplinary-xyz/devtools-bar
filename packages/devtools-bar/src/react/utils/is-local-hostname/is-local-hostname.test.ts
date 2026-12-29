import { describe, expect, it } from 'vitest';

import { hostnameOfHostHeader, isLocalHostname } from './is-local-hostname';

describe('isLocalHostname', () => {
  it.each([
    'localhost',
    '127.0.0.1',
    '127.8.9.10',
    '[::1]',
    'myapp.local',
    'app.localhost',
    'LOCALHOST.',
  ])('treats %s as local', (host) => {
    expect(isLocalHostname(host)).toBe(true);
  });

  it.each([
    'myapp.com',
    'myapp-git-main.vercel.app',
    'local.example.com',
    '128.0.0.1',
    '127.0.0.256',
  ])('treats %s as remote', (host) => {
    expect(isLocalHostname(host)).toBe(false);
  });
});

describe('hostnameOfHostHeader', () => {
  it.each([
    ['localhost:3000', 'localhost'],
    ['LOCALHOST.', 'localhost'],
    ['127.0.0.1', '127.0.0.1'],
    ['[::1]:3000', '[::1]'],
    ['[::1]', '[::1]'],
    ['youdesc.local:443', 'youdesc.local'],
    ['  example.com  ', 'example.com'],
  ])('parses %s as %s', (header, hostname) => {
    expect(hostnameOfHostHeader(header)).toBe(hostname);
  });

  // Each of these came out as a local name from the old, loose parser.
  it.each([
    '[::1].evil.com',
    '[::1]evil:80',
    '[::1]:80evil',
    'localhost:3000@evil.com',
    'localhost@evil.com',
    'localhost:abc',
    'localhost,evil.com',
    'localhost/evil',
    'local host',
    '[evil.com]',
    '',
  ])('fails closed on %s', (header) => {
    expect(hostnameOfHostHeader(header)).toBe('');
  });

  it('is empty for a missing header', () => {
    expect(hostnameOfHostHeader(null)).toBe('');
    expect(hostnameOfHostHeader(undefined)).toBe('');
  });
});

describe('isLocalHostname with extraLocalHostnames', () => {
  it('accepts exactly the listed names, case-insensitively', () => {
    expect(isLocalHostname('myapp.test')).toBe(false);
    expect(isLocalHostname('MyApp.Test', ['myapp.test'])).toBe(true);
    expect(isLocalHostname('evil.myapp.test', ['myapp.test'])).toBe(false);
  });
});
