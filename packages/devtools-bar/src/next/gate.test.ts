import { describe, expect, it } from 'vitest';

import { decideDevtoolsBar, type DevtoolsBarGateInput } from './gate';

const TOKEN = 'a'.repeat(64);

const input = (
  over: Partial<DevtoolsBarGateInput> & {
    cookies?: Record<string, string>;
  } = {}
): DevtoolsBarGateInput => ({
  nodeEnv: 'development',
  host: 'localhost:3000',
  localClientHeader: null,
  localClientToken: TOKEN,
  cookie: (name) => over.cookies?.[name],
  ...over,
});

/** The ship-check matrix (.claude/skills/devbar-ship-check), one row per case. */
describe('decideDevtoolsBar', () => {
  describe('next dev', () => {
    it('shows on localhost (host check)', () => {
      expect(decideDevtoolsBar(input()).render).toBe(true);
    });
    it.each([
      '127.0.0.1:3000',
      '127.4.5.6',
      '[::1]:3000',
      'myapp.local',
      'app.localhost',
    ])('shows on local host %s', (host) =>
      expect(decideDevtoolsBar(input({ host })).render).toBe(true)
    );
    it.each([
      '192.168.1.20:3000',
      'example.com',
      'localhost.evil.com',
      '',
      // A loose Host parser read each of these as local.
      '[::1].evil.com',
      '[::1]evil:80',
      'localhost:3000@evil.com',
      '127.0.0.1.nip.io',
    ])('hides on non-local host %s', (host) =>
      expect(decideDevtoolsBar(input({ host })).render).toBe(false)
    );
    it('header mode: needs the node-half mark, whatever the Host says', () => {
      const opts = { localClient: 'header' as const };
      expect(decideDevtoolsBar(input(), opts).render).toBe(false);
      expect(
        decideDevtoolsBar(input({ localClientHeader: TOKEN }), opts).render
      ).toBe(true);
      // LAN device on Portless `myapp.local`: the node half never marks it.
      expect(
        decideDevtoolsBar(input({ host: 'myapp.local' }), opts).render
      ).toBe(false);
    });
    it('header mode: a forged constant or wrong token is not the mark', () => {
      const opts = { localClient: 'header' as const };
      for (const forged of [
        '1',
        'true',
        'b'.repeat(64),
        `${TOKEN}x`,
        TOKEN.slice(1),
      ]) {
        expect(
          decideDevtoolsBar(input({ localClientHeader: forged }), opts).render
        ).toBe(false);
      }
    });
    it('header mode: without the node half (no token) nothing is local', () => {
      // Plain `next dev -H 0.0.0.0`: a LAN client sends the header itself.
      const opts = { localClient: 'header' as const };
      for (const localClientToken of [undefined, null, '']) {
        expect(
          decideDevtoolsBar(
            input({ localClientToken, localClientHeader: '1' }),
            opts
          ).render
        ).toBe(false);
        expect(
          decideDevtoolsBar(
            input({ localClientToken, localClientHeader: '' }),
            opts
          ).render
        ).toBe(false);
      }
    });
    it('host mode: x.localhost is local under next dev', () => {
      expect(
        decideDevtoolsBar(input({ host: 'x.localhost:3000' })).render
      ).toBe(true);
    });
  });

  describe('production build', () => {
    const prod = (host: string) => input({ nodeEnv: 'production', host });
    it('dev-only: hidden even on localhost', () => {
      expect(decideDevtoolsBar(prod('localhost:3000')).render).toBe(false);
    });
    it('dev-only: a forged local-client header changes nothing', () => {
      expect(
        decideDevtoolsBar(
          input({ nodeEnv: 'production', localClientHeader: '1' }),
          { localClient: 'header' }
        ).render
      ).toBe(false);
    });
    it.each(['localhost:3000', '127.0.0.1', '[::1]:3000'])(
      'dev-or-local-host: shown on loopback %s',
      (host) =>
        expect(
          decideDevtoolsBar(prod(host), { mode: 'dev-or-local-host' }).render
        ).toBe(true)
    );
    it.each([
      'example.com',
      'myapp-git-main.vercel.app',
      'myapp.local',
      '10.0.0.4',
      'localhost.evil.com',
      'x.localhost',
      '127.0.0.1.nip.io',
      '[::1].evil.com',
      '[::1]evil:80',
      'localhost:3000@evil.com',
    ])('dev-or-local-host: hidden on %s', (host) =>
      expect(
        decideDevtoolsBar(prod(host), { mode: 'dev-or-local-host' }).render
      ).toBe(false)
    );
    it('dev-or-local-host: a forged local-client header does not beat a remote Host', () => {
      expect(
        decideDevtoolsBar(
          input({
            nodeEnv: 'production',
            localClientHeader: '1',
            host: 'evil.com',
          }),
          { mode: 'dev-or-local-host' }
        ).render
      ).toBe(false);
      expect(
        decideDevtoolsBar(
          input({
            nodeEnv: 'production',
            localClientHeader: TOKEN,
            host: 'evil.com',
          }),
          { mode: 'dev-or-local-host', localClient: 'header' }
        ).render
      ).toBe(false);
    });
    it('dev-or-local-host: extra local hostnames are opt-in', () => {
      expect(
        decideDevtoolsBar(prod('myapp.local'), {
          mode: 'dev-or-local-host',
          extraLocalHostnames: ['myapp.local'],
        }).render
      ).toBe(true);
    });
  });

  describe('opt-outs', () => {
    it('hides under the test runner unless the app opts in', () => {
      expect(decideDevtoolsBar(input(), { isTest: true }).render).toBe(false);
      expect(
        decideDevtoolsBar(input(), { isTest: true, showInTests: true }).render
      ).toBe(true);
    });
    it('honours devtools_bar=off', () => {
      expect(
        decideDevtoolsBar(input({ cookies: { devtools_bar: 'off' } })).render
      ).toBe(false);
    });
    it('honours an extra opt-out cookie (optOutCookies)', () => {
      const i = input({ cookies: { 'dev-bar': 'off' } });
      expect(decideDevtoolsBar(i).render).toBe(true);
      expect(decideDevtoolsBar(i, { optOutCookies: ['dev-bar'] }).render).toBe(
        false
      );
    });
    it('still honours the deprecated legacyOptOutCookies', () => {
      const i = input({ cookies: { 'dev-bar': 'off' } });
      expect(
        decideDevtoolsBar(i, { legacyOptOutCookies: ['dev-bar'] }).render
      ).toBe(false);
    });
  });

  it('always explains itself', () => {
    expect(decideDevtoolsBar(input({ nodeEnv: 'production' })).reason).toMatch(
      /production/
    );
  });
});
