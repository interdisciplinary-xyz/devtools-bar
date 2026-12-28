import { describe, expect, it } from 'vitest';

import { decideDevtoolsBar, type DevtoolsBarGateInput } from './gate';

const input = (over: Partial<DevtoolsBarGateInput> & { cookies?: Record<string, string> } = {}): DevtoolsBarGateInput => ({
  nodeEnv: 'development',
  host: 'localhost:3000',
  localClientHeader: null,
  cookie: (name) => over.cookies?.[name],
  ...over,
});

/** The ship-check matrix (.claude/skills/devbar-ship-check), one row per case. */
describe('decideDevtoolsBar', () => {
  describe('next dev', () => {
    it('shows on localhost (host check)', () => {
      expect(decideDevtoolsBar(input()).render).toBe(true);
    });
    it.each(['127.0.0.1:3000', '127.4.5.6', '[::1]:3000', 'youdesc.local', 'app.localhost'])(
      'shows on local host %s',
      (host) => expect(decideDevtoolsBar(input({ host })).render).toBe(true)
    );
    it.each(['192.168.1.20:3000', 'example.com', 'localhost.evil.com', ''])(
      'hides on non-local host %s',
      (host) => expect(decideDevtoolsBar(input({ host })).render).toBe(false)
    );
    it('header mode: needs the node-half mark, whatever the Host says', () => {
      const opts = { localClient: 'header' as const };
      expect(decideDevtoolsBar(input(), opts).render).toBe(false);
      expect(decideDevtoolsBar(input({ localClientHeader: '1' }), opts).render).toBe(true);
      // LAN device on Portless `myapp.local`: the node half never marks it.
      expect(decideDevtoolsBar(input({ host: 'myapp.local' }), opts).render).toBe(false);
    });
  });

  describe('production build', () => {
    const prod = (host: string) => input({ nodeEnv: 'production', host });
    it('dev-only: hidden even on localhost', () => {
      expect(decideDevtoolsBar(prod('localhost:3000')).render).toBe(false);
    });
    it('dev-only: a forged local-client header changes nothing', () => {
      expect(
        decideDevtoolsBar(input({ nodeEnv: 'production', localClientHeader: '1' }), { localClient: 'header' }).render
      ).toBe(false);
    });
    it.each(['localhost:3000', '127.0.0.1', '[::1]:3000'])(
      'dev-or-local-host: shown on loopback %s',
      (host) => expect(decideDevtoolsBar(prod(host), { mode: 'dev-or-local-host' }).render).toBe(true)
    );
    it.each(['respect.click', 'myapp-git-main.vercel.app', 'myapp.local', '10.0.0.4'])(
      'dev-or-local-host: hidden on %s',
      (host) => expect(decideDevtoolsBar(prod(host), { mode: 'dev-or-local-host' }).render).toBe(false)
    );
    it('dev-or-local-host: extra local hostnames are opt-in', () => {
      expect(
        decideDevtoolsBar(prod('youdesc.local'), { mode: 'dev-or-local-host', extraLocalHostnames: ['youdesc.local'] }).render
      ).toBe(true);
    });
  });

  describe('opt-outs', () => {
    it('hides under the test runner unless the app opts in', () => {
      expect(decideDevtoolsBar(input(), { isTest: true }).render).toBe(false);
      expect(decideDevtoolsBar(input(), { isTest: true, showInTests: true }).render).toBe(true);
    });
    it('honours devtools_bar=off', () => {
      expect(decideDevtoolsBar(input({ cookies: { devtools_bar: 'off' } })).render).toBe(false);
    });
    it("honours a legacy cookie (respect.click's dev-bar=off)", () => {
      const i = input({ cookies: { 'dev-bar': 'off' } });
      expect(decideDevtoolsBar(i).render).toBe(true);
      expect(decideDevtoolsBar(i, { legacyOptOutCookies: ['dev-bar'] }).render).toBe(false);
    });
  });

  it('always explains itself', () => {
    expect(decideDevtoolsBar(input({ nodeEnv: 'production' })).reason).toMatch(/production/);
  });
});
