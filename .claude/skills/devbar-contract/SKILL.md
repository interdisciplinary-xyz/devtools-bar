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
| `…/react/lazy` | `'use client'` | `<DevtoolsBarLazy>`: the bar and its stylesheet in their own chunk (`next/dynamic`, `ssr: false`) |
| `…/next` | server | `shouldRenderDevtoolsBar(opts)`, `explainDevtoolsBarGate(opts)` (with a reason), pure `decideDevtoolsBar(input, opts)`, `<DevtoolsBarGate {...opts}>` (renders children only when the gate says yes) |
| `…/next/config` | plain Node JS | `withDevtoolsBar(nextConfig)`: adds the package to `transpilePackages` (ADR 0004) |
| `…/node` | plain Node | `withDevRequestLog(handler, { port, appDir, localeSegment? })`, `withDevWarmUp(handler, { port, path })` for a custom `server.js`. Both install nothing unless `NODE_ENV === 'development'` when called, and then answer 404 to `/__dev/*` |
| `…/payload` | plain ESM JS + `.d.ts`, no `payload` import | `devtoolsBarPlugin(opts)` (mounts the bar in `/admin` via `admin.components.header`), `payloadDevtoolsLinks(config)`, `payloadDevtoolsGraphql(config)` |
| `…/payload/admin` | server | `<DevtoolsBarAdmin payload devtools>`: the component the plugin mounts |
| `…/styles.css` | CSS | scoped under `[data-devtools-bar]`, themable through `--dtb-*` variables; the defaults sit under `:where()` so any host rule wins |
| `…/tailwind.css` | CSS | Tailwind v4: `--font-mono` and `--color-devtools-{accent,bg,fg,fg-strong,border}` → `--dtb-*` |
| `…/tailwind` | plain JS | Tailwind v3 plugin: `fontFamily.mono`, `colors.devtools.*` → `--dtb-*` |
| `…/markers.json` | JSON | string literals that only the bar contains, for `tools/check-not-shipped.mjs` |

## `<DevtoolsBar>` props

```ts
type DevtoolsBarProps = {
  appId: string;                      // the panel's title
  brandLabel?: string;
  links: { label; href; devOnly?; newTab? }[];   // devOnly: hidden outside `next dev`
  storagePrefix?: string;             // default 'dev_' → `<prefix>dev_toolbar_corner`, …
  user?: { email?; plan?; role? } | null;   // omit to hide the readout
  locale?: string; locales?: string[]; defaultLocale?: string;
  switches?: { id; label; value; options[]; onChange }[];
  slots?: { status?: ReactNode; locale?: ReactNode; end?: ReactNode };
  graphql?: { endpoints?: (string | RegExp)[] };   // default: any path ending in /graphql
  features?: {
    viewport?; pathname?; user?;
    requestLogger?;                   // the API page; default NODE_ENV==='development'
    serverRequestLog?;                // poll /__dev/request-log; off without a custom server.js
    routeMap?; launcherOffset?;       // launcherOffset: extra px from the corner
  };
  breakpoints?: Record<string, number>;     // default Tailwind's sm..2xl
  shell?: 'site' | 'app' | 'admin';
  defaultCorner?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';  // default bottom-right
  zIndex?: number;                    // default 9998, launcher and panel
  reserveNextIndicator?: boolean;     // default true under `next dev`: bottom-left sits above Next's "N"
};
```

## The render gate: exactly one

`decideDevtoolsBar(input, options)` fails closed, in this order:
1. `isTest && !showInTests` → hidden
2. cookie `devtools_bar=off`, or any of `optOutCookies` (deprecated alias `legacyOptOutCookies`) `=off` → hidden
3. `NODE_ENV === 'development'`:
   - `localClient: 'header'`: shown only when `x-dev-local-client` equals the node half's per-process
     token. `./node` generates it when it loads, puts it in `process.env.DEVTOOLS_BAR_LOCAL_TOKEN`
     (`DEV_LOCAL_CLIENT_TOKEN_ENV`), strips any client copy of the header and sets it on requests from
     this machine. No node half (plain `next dev`) → no token → hidden. LAN-safe behind Portless `--lan`.
   - `localClient: 'host'` (default): shown when `Host` is local (`localhost`, `127.0.0.0/8`, `[::1]`, `*.local`, `*.localhost`).
4. Production build: `mode: 'dev-only'` (default) → hidden. `mode: 'dev-or-local-host'` → shown only on
   loopback, or on `extraLocalHostnames` (e.g. `myapp.local`). This trusts the client-written `Host`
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

- `[data-devtools-bar]`: the root, a fixed box in one corner holding the launcher and the panel. Theme it via
  `--dtb-*` variables. It takes no layout: nothing on the page moves (ADR 0002).
- `[data-devtools-bar][data-corner='top-left'|'top-right'|'bottom-left'|'bottom-right']`: where it is.
- `[data-devtools-bar][data-open='true'|'false']`: panel open or closed.
- `[data-devtools-bar][data-shell='site'|'app'|'admin']`: the `shell` prop, for host CSS and tests only (the bar
  doesn't style by it).
- Slot content is the host's, shown in the panel's menu. It inherits the bar's font and colour, but no package
  reset, focus or box-sizing rule touches it. Slots never scroll (drop-up menus work).
- Class names starting with `dtb-` are **internal**. Don't target them from an app.

## Test ids (stable)

`devtools-bar` (root), `devtools-bar-toggle` (the launcher), `devtools-bar-panel`, `devtools-bar-link-<slug>` (in the menu) and
`devtools-bar-switch-<id>` (on the Switches page): open the panel first. The old ids `dev-bar` and
`dev-bar-toggle` are used only by respect.click's unit specs (`dev-bar.spec.tsx`), not by e2e. Migrate the specs and drop the old ids, with no aliasing.

## a11y (all required)

- The launcher is a `<button aria-expanded aria-controls>` named "Developer tools" (plus ", N failed requests");
  its badge is `aria-hidden`. Alt + arrow keys move it a corner over; a drag under 4px is still a click.
- The panel is a non-modal `role="dialog"`. Its menu lists the links directly; Switches and API requests are
  drill-in pages. Focus goes to the first link on open (else the first row), to "Back to menu" on a drill-in
  page, and back to the row on return. Esc goes back a page, then closes onto the launcher. A press
  outside closes it without moving focus.
- `focus-visible` outline. Link labels aren't translated. Respects `prefers-reduced-motion`.
- Below 480px the panel is a sheet along the bottom (above Next's badge under `next dev`).
- The API requests page has two tabs, **Route map** (first, the default) and **Suggestions** (rules over the
  recorded run: failing, N+1, waterfall, duplicate, heavy, slow; `utils/request-suggestions`). No live tab.
- GraphQL (ADR 0003 D3): requests to a path ending in `/graphql` record their operation (name, type, selection
  depth, introspection, variables hash; `utils/graphql-operation`) and the `errors` count of the response.
  The route map keys them per operation. Extra rules: errors in a 200, per-item calls (one operation, many
  variable sets), merge (3+ separate queries on a route), deep selections, unnamed operations, introspection.
  Browser requests only: the node half doesn't read bodies.

## Not in the package

App auth, brand config, `next-intl`, Payload, icon libraries, Tailwind, and app routes. Those belong in
the app's adapter.
