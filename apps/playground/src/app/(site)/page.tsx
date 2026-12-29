import { explainDevtoolsBarGate } from '@interdisciplinary/devtools-bar/next';
import { DEV_LOCAL_CLIENT_HEADER } from '@interdisciplinary/devtools-bar/protocol';
import { cookies, headers } from 'next/headers';

import { PROFILE_IDS, PROFILES } from '@/devtools/profiles';
import { readPlaygroundState } from '@/devtools/state';

/** Every feature of the bar, the preset that shows it, and how to try it. */
const FEATURES: [string, string, string][] = [
  [
    'Fold to a tab, remembered across shells',
    'all',
    'Click “dev”. Reload, then open /admin: it stays folded.',
  ],
  [
    'Toggle is a named button with aria-expanded, 44px targets',
    'all',
    'Tab to “dev”; a screen reader says “dev, button, expanded”.',
  ],
  [
    'Quick links (same tab / new tab ↗)',
    'all; new tab: node-half',
    'Admin, Design system, Test check … Health opens a new tab.',
  ],
  [
    'Payload links (Admin, GraphQL) from payloadDevtoolsLinks',
    'everything, payload',
    'GraphQL is devOnly, like Payload’s playground.',
  ],
  [
    'devOnly links hidden on a production build',
    'everything, payload',
    'API docs and Emails disappear under `pnpm build && pnpm start`.',
  ],
  [
    'App · brand · locale readout',
    'everything, node-half',
    'Left of the info row.',
  ],
  ['Viewport size + active breakpoint', 'all', 'Resize the window.'],
  ['Current pathname', 'all', 'Navigate; it follows client-side navigation.'],
  ['User email · plan · role', 'all', 'Switch “User”.'],
  [
    'Host switches (segmented controls)',
    'everything, node-half (release stage)',
    '“Release” changes the banner below; “Preset” and “User” are switches too.',
  ],
  [
    'Locale slot (server component)',
    'next-dev (inline), everything, node-half (drop-up)',
    'en / pl in the bar.',
  ],
  ['Status slot', 'everything, next-dev', '“assist: …” in the bar.'],
  [
    'Shell placement + content inset',
    'all',
    'Open the App shell: “dev” lines up with the content, not the sidebar.',
  ],
  [
    'Payload /admin via DevtoolsBarAdmin (payload/admin)',
    'all',
    'Open /admin: the preset’s gate and links, plus Admin and GraphQL.',
  ],
  [
    'In-flow spacer: page bottom never hidden',
    'all',
    'Scroll to the very bottom of this page.',
  ],
  [
    'API logger: live browser + server requests',
    'everything, node-half',
    'Request demo page; “Show list”. srv = made by the Node server.',
  ],
  [
    'Request filters, totals, ×n duplicates, copy JSON, clear',
    'all',
    'Request demo: “Fire duplicates”.',
  ],
  [
    'Route map: coverage of every route, per-route requests',
    'all; from /sitemap.xml: next-dev, payload',
    'API → Route map.',
  ],
  [
    'Route autoplay (visit every unvisited route)',
    'all',
    'Route map → Play. The folded tab shows ▶ n while it runs.',
  ],
  ['Export route map JSON', 'all', 'Route map → Export JSON.'],
  [
    'Server gate: dev-only vs dev-or-local-host',
    'node-half vs the others',
    'Gate inspector below; switch Preset.',
  ],
  [
    'Extra local hostnames (Host check)',
    'next-dev',
    'Open via myapp.local (hosts file) on a local prod build.',
  ],
  [
    'Local-client header from the node half (LAN-safe)',
    'everything, node-half',
    'Open from another device on your LAN: no bar.',
  ],
  [
    'Opt-out cookie (devtools_bar=off, optOutCookies dev-bar=off)',
    'everything, payload',
    'Buttons below.',
  ],
  ['Hidden under the test runner', 'all', 'PLAYGROUND_TEST=1 pnpm dev.'],
  [
    'Lazy chunk: visitors never download it',
    'all',
    'tools/check-not-shipped.mjs after a build.',
  ],
];

export default async function Home() {
  const state = await readPlaygroundState();
  const gate = await explainDevtoolsBarGate({
    ...state.profile.gate,
    isTest: process.env.PLAYGROUND_TEST === '1',
  });
  const h = await headers();
  const c = await cookies();
  const optedOut =
    c.get('devtools_bar')?.value === 'off' || c.get('dev-bar')?.value === 'off';

  return (
    <>
      <section className={`pg-banner pg-banner--${state.stage}`}>
        Release stage: <strong>{state.stage}</strong> · locale{' '}
        <strong>{state.locale}</strong> · user{' '}
        <strong>{state.user?.email ?? 'anonymous'}</strong>
      </section>

      <h1>One devtools bar, every feature</h1>
      <p className='pg-lede'>
        This app mounts <code>@interdisciplinary/devtools-bar</code> the way a
        Next.js + Payload app does. The <strong>Preset</strong> switch in the
        bar swaps between ways of wiring it.
      </p>

      <h2>Gate inspector</h2>
      <dl className='pg-gate'>
        <dt>Preset</dt>
        <dd>
          <strong>{state.profileId}</strong>: {state.profile.description}
        </dd>
        <dt>Options</dt>
        <dd>
          <code>{JSON.stringify(state.profile.gate)}</code>
        </dd>
        <dt>NODE_ENV</dt>
        <dd>
          <code>{process.env.NODE_ENV}</code>
        </dd>
        <dt>Host</dt>
        <dd>
          <code>{h.get('host')}</code>
        </dd>
        <dt>{DEV_LOCAL_CLIENT_HEADER}</dt>
        <dd>
          <code>{h.get(DEV_LOCAL_CLIENT_HEADER) ?? '(absent)'}</code>
        </dd>
        <dt>Decision</dt>
        <dd data-testid='gate-decision'>
          <strong className={gate.render ? 'pg-ok' : 'pg-no'}>
            {gate.render ? 'render' : 'hidden'}
          </strong>
          : {gate.reason}
        </dd>
      </dl>
      <p className='pg-actions'>
        {optedOut ? (
          <a className='pg-btn' href='/api/locale?optout=clear'>
            Clear opt-out cookies
          </a>
        ) : (
          <>
            <a className='pg-btn' href='/api/locale?optout=devtools_bar'>
              Set devtools_bar=off
            </a>
            <a className='pg-btn' href='/api/locale?optout=dev-bar'>
              Set dev-bar=off (optOutCookies)
            </a>
          </>
        )}
      </p>

      <h2>Presets</h2>
      <ul className='pg-profiles'>
        {PROFILE_IDS.map((id) => (
          <li
            key={id}
            aria-current={id === state.profileId ? 'true' : undefined}
          >
            <strong>{id}</strong>: {PROFILES[id].description}
          </li>
        ))}
      </ul>

      <h2>Feature checklist ({FEATURES.length})</h2>
      <div className='pg-scroll'>
        <table className='pg-table'>
          <thead>
            <tr>
              <th>Feature</th>
              <th>Preset</th>
              <th>Try it</th>
            </tr>
          </thead>
          <tbody>
            {FEATURES.map(([f, preset, how]) => (
              <tr key={f}>
                <td>{f}</td>
                <td>{preset}</td>
                <td>{how}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className='pg-last-row'>
        Last row of the page. If you can read this above the bar, the spacer
        works.
      </p>
    </>
  );
}
