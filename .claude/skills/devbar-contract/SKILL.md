---
name: devbar-contract
description: >-
  The contract of @interdisciplinary/devtools-bar: entry points, props and slots, the single
  render gate, protocol literals, storage keys, test ids, styling and a11y requirements. Load
  before writing package code, writing an app adapter, or reviewing either. Only devbar-architect
  changes it, together with an ADR.
---

# devtools-bar contract (v0.1.0, implemented in `packages/devtools-bar`)

The source of truth is the code: `src/react/components/devtools-bar/devtools-bar.constants.ts` (props)
and `src/next/gate.ts` (the gate). This page summarises them. Change both together, with an ADR.

## Entry points

| export | runtime | contents |
| --- | --- | --- |
| `@interdisciplinary/devtools-bar/protocol` | plain ESM JS + JSDoc | header names, `/__dev/*` paths, `createDevStorageKeys(prefix)`, opt-out cookie name |
| `…/react` | `'use client'` | `<DevtoolsBar>`, `DEVTOOLS_BAR_TEST_IDS`, `DEFAULT_BREAKPOINTS`, `isLocalHostname`, types |
| `…/react/lazy` | `'use client'` | `<DevtoolsBarLazy>`: the bar in its own chunk (`next/dynamic`, `ssr: false`) |
| `…/next` | server | `shouldRenderDevtoolsBar(opts)`, `explainDevtoolsBarGate(opts)` (with a reason), pure `decideDevtoolsBar(input, opts)` |
| `…/node` | plain Node | `withDevRequestLog(handler, { port, appDir, localeSegment? })`, `withDevWarmUp(handler, { port, path })` for a custom `server.js`. Both install nothing unless `NODE_ENV === 'development'` when called, and then answer 404 to `/__dev/*` |
| `…/styles.css` | CSS | scoped under `[data-devtools-bar]`, themable through `--dtb-*` variables |
| `…/markers.json` | JSON | string literals that only the bar contains, for `tools/check-not-shipped.mjs` |

## `<DevtoolsBar>` props

```ts
type DevtoolsBarProps = {
  appId: string;                      // shown in the info row
  brandLabel?: string;
  links: { label; href; devOnly?; newTab? }[];   // devOnly: hidden outside `next dev`
  storagePrefix?: string;             // default 'dev_' → `<prefix>dev_toolbar_collapsed`, …
  legacyFoldKeys?: { key; foldedValue }[];  // read once, migrated, removed
  user?: { email?; plan?; role? } | null;   // omit to hide the readout
  locale?: string; locales?: string[]; defaultLocale?: string;
  switches?: { id; label; value; options[]; onChange }[];
  slots?: { status?: ReactNode; locale?: ReactNode; end?: ReactNode };
  features?: { viewport?; pathname?; user?; requestLogger?; routeMap? };  // logger default: NODE_ENV==='development'
  breakpoints?: Record<string, number>;     // default Tailwind's sm..2xl
  shell?: 'site' | 'app' | 'admin';
  insetStart?: string;                // CSS length so `dev` lines up with the content edge
  spacer?: boolean;                   // default true
  zIndex?: number;                    // default 9998
  reserveNextIndicator?: boolean;     // default true under `next dev`: room for Next's "N" badge
};
```

## The render gate: exactly one

`decideDevtoolsBar(input, options)` fails closed, in this order:
1. `isTest && !showInTests` → hidden
2. cookie `devtools_bar=off`, or any of `legacyOptOutCookies` (respect.click: `dev-bar`) `=off` → hidden
3. `NODE_ENV === 'development'`:
   - `localClient: 'header'`: shown only when `x-dev-local-client` equals the node half's per-process
     token. `./node` generates it when it loads, puts it in `process.env.DEVTOOLS_BAR_LOCAL_TOKEN`
     (`DEV_LOCAL_CLIENT_TOKEN_ENV`), strips any client copy of the header and sets it on requests from
     this machine. No node half (plain `next dev`) → no token → hidden. LAN-safe behind Portless `--lan`.
   - `localClient: 'host'` (default): shown when `Host` is local (`localhost`, `127.0.0.0/8`, `[::1]`, `*.local`, `*.localhost`).
4. Production build: `mode: 'dev-only'` (default) → hidden. `mode: 'dev-or-local-host'` → shown only on
   loopback, or on `extraLocalHostnames` (youdesc: `youdesc.local`). This trusts the client-written `Host`
   header, so it is only safe where something in front routes by Host (Vercel). It does **not** protect a
   `next start` that a LAN can reach directly: anyone there can send `Host: localhost`.

The `Host` header is parsed strictly (`name[:port]` or `[ipv6][:port]`); anything else, such as
`[::1].evil.com` or `localhost:3000@evil.com`, counts as no host and is hidden.
`X-Forwarded-Host` is never read. The client bar also renders nothing until it has mounted and seen a local hostname.

## Storage keys

Through `createDevStorageKeys(prefix)`: `dev_toolbar_collapsed`, `dev_toolbar_logger`, `dev_route_map`
(local), and `dev_route_map_pending_nav`, `dev_route_autoplay` (session).
Legacy keys to migrate: youdesc `yt-manager:dev-bar-folded` (`'folded'|'open'`), respect.click
`dev-bar` (`LOCAL_STORAGE_KEYS.DEV_BAR`, `'folded'|'open'`), empatalk `empatalk_` prefix (`'1'|'0'`).

## Public DOM hooks (stable, for host CSS)

- `[data-devtools-bar]`: the root `<nav>`. Theme it via `--dtb-*` variables.
- `[data-devtools-bar][data-open='true'|'false']`: open or folded.
- `[data-devtools-bar][data-shell='site'|'app'|'admin']`: the `shell` prop, for host CSS and tests only (the bar
  doesn't style by it).
- `[data-devtools-bar][data-rows='1'|'2']`: height is `44px × 1`, or `44px + 36px` with the API logger row.
  Hosts lift their own fixed-bottom UI with `html:has([data-devtools-bar][data-rows='2'])`.
- `[data-devtools-bar-spacer]`: the in-flow spacer (`spacer={false}` to manage clearance yourself, e.g. in Payload admin).
- Heights: `--dtb-row-height` (44px) and `--dtb-logger-height` (36px) are read with those fallbacks by the bar
  **and** its spacer (a sibling of the bar). Override them on `:root` or another common ancestor, not on
  `[data-devtools-bar]`, or the spacer won't follow.
- Slot content is the host's. It inherits the bar's font and colour, but no package reset, focus or
  box-sizing rule touches it. Slots never scroll (drop-up menus work). When they would leave the links less
  than one link wide, they move into a tray above the bar's end edge, opened by a "More developer tools"
  button (`aria-expanded`, Escape closes it).
- Class names starting with `dtb-` are **internal**. Don't target them from an app.

## Test ids (stable)

`devtools-bar` (root), `devtools-bar-toggle`, `devtools-bar-link-<slug>`, `devtools-bar-switch-<id>`. The old ids `dev-bar` and
`dev-bar-toggle` are used only by respect.click's unit specs (`dev-bar.spec.tsx`), not by e2e. Migrate the specs and drop the old ids, with no aliasing.

## a11y (all required)

- Root is a `<nav aria-label="Developer tools">` with `data-devtools-bar`
- Toggle is a `<button aria-expanded>` named by its visible text `dev`. No `aria-controls`, because the
  content unmounts when folded.
- Targets are the full 44px bar height. `focus-visible` outline. Link labels aren't translated.
- An in-flow spacer or body clearance, so the fixed bar never hides the page's last row
- Respects `prefers-reduced-motion`. No content shift on fold.
- Folding with the end "Fold developer tools" button moves focus to the `dev` toggle (the button unmounts).

## Not in the package

App auth, brand config, `next-intl`, Payload, icon libraries, Tailwind, and app routes. Those belong in
the app's adapter.
