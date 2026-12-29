import { explainDevtoolsBarGate } from '@interdisciplinary/devtools-bar/next';
import { DEV_LOCAL_CLIENT_HEADER } from '@interdisciplinary/devtools-bar/protocol';
import { cookies, headers } from 'next/headers';

import { PROFILE_IDS, PROFILES } from '@/devtools/profiles';
import { readPlaygroundState } from '@/devtools/state';

/** Every feature of the three source bars, and where to see it here. */
const FEATURES: [string, string, string][] = [
  [
    'Fold to a tab, remembered across shells',
    'all three',
    'Click “dev”. Reload, then open /admin: it stays folded.',
  ],
  [
    'Legacy fold key migrated once',
    'youdesc, respect',
    'Profile youdesc: set localStorage “yt-manager:dev-bar-folded”=folded, reload.',
  ],
  [
    'Toggle is a named button with aria-expanded, 44px targets',
    'youdesc',
    'Tab to “dev”; a screen reader says “dev, button, expanded”.',
  ],
  [
    'Quick links (same tab / new tab ↗)',
    'all; new tab: empatalk',
    'Admin, Design system, Test check … Health opens a new tab.',
  ],
  [
    'devOnly links hidden on a production build',
    'respect',
    'API docs and Emails disappear under `pnpm build && pnpm start`.',
  ],
  ['App · brand · locale readout', 'empatalk', 'Left of the info row.'],
  ['Viewport size + active breakpoint', 'empatalk', 'Resize the window.'],
  [
    'Current pathname',
    'empatalk',
    'Navigate; it follows client-side navigation.',
  ],
  ['User email · plan · role', 'empatalk', 'Switch “User”.'],
  [
    'Host switches (segmented controls)',
    'empatalk (release stage)',
    '“Release” changes the banner below; “Profile” and “User” are switches too.',
  ],
  [
    'Locale slot (server component)',
    'youdesc, empatalk',
    'en / pl in the bar.',
  ],
  ['Status slot', 'youdesc', '“assist: …” in the bar.'],
  [
    'Shell placement + content inset',
    'youdesc',
    'Open the App shell: “dev” lines up with the content, not the sidebar.',
  ],
  ['Mounted in a separate admin shell', 'youdesc, respect', 'Open /admin.'],
  [
    'In-flow spacer: page bottom never hidden',
    'empatalk, youdesc',
    'Scroll to the very bottom of this page.',
  ],
  [
    'API logger: live browser + server requests',
    'empatalk',
    'Request demo page; “Show list”. srv = made by the Node server.',
  ],
  [
    'Request filters, totals, ×n duplicates, copy JSON, clear',
    'empatalk',
    'Request demo: “Fire duplicates”.',
  ],
  [
    'Route map: coverage of every route, per-route requests',
    'empatalk',
    'API → Route map.',
  ],
  [
    'Route autoplay (visit every unvisited route)',
    'empatalk',
    'Route map → Play. The folded tab shows ▶ n while it runs.',
  ],
  ['Export route map JSON', 'empatalk', 'Route map → Export JSON.'],
  [
    'Server gate: dev-only vs dev-or-local-host',
    'empatalk vs youdesc/respect',
    'Gate inspector below; switch Profile.',
  ],
  [
    'Local-client header from the node half (LAN-safe)',
    'empatalk',
    'Open from another device on your LAN: no bar.',
  ],
  [
    'Opt-out cookie (devtools_bar=off, legacy dev-bar=off)',
    'respect',
    'Buttons below.',
  ],
  ['Hidden under the test runner', 'respect', 'PLAYGROUND_TEST=1 pnpm dev.'],
  [
    'Lazy chunk: visitors never download it',
    'respect, empatalk',
    'tools/check-not-shipped.mjs after a build.',
  ],
];

export default async function Home() {
  const state = await readPlaygroundState();
  const gate = await explainDevtoolsBarGate(state.profile.gate);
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
        This app mounts <code>@interdisciplinary/devtools-bar</code> the way
        youdesc, respect.click and empatalk will. The <strong>Profile</strong>{' '}
        switch in the bar swaps between each app&apos;s configuration.
      </p>

      <h2>Gate inspector</h2>
      <dl className='pg-gate'>
        <dt>Profile</dt>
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
              Set legacy dev-bar=off
            </a>
          </>
        )}
      </p>

      <h2>Profiles</h2>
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
              <th>From</th>
              <th>Try it</th>
            </tr>
          </thead>
          <tbody>
            {FEATURES.map(([f, from, how]) => (
              <tr key={f}>
                <td>{f}</td>
                <td>{from}</td>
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
