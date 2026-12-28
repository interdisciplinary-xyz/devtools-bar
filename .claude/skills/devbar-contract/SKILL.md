---
name: devbar-contract
description: >-
  The contract of @interdisciplinary/devtools-bar: entry points, props and slots, the single
  render gate, protocol literals, storage keys, test ids, styling and a11y requirements. Load
  before writing package code, writing an app adapter, or reviewing either. Only devbar-architect
  changes it, together with an ADR.
---

# devtools-bar contract (draft v0, following ADR 0001)

Items marked **⟂** depend on an open ADR decision. Don't build them yet.

## Entry points

| export | runtime | contents |
| --- | --- | --- |
| `@interdisciplinary/devtools-bar/protocol` | plain ESM JS + JSDoc | header names, `/__dev/*` paths, `createDevStorageKeys(prefix)`, test ids |
| `…/react` | `'use client'` | `<DevtoolsBar>` and its parts (`RequestLogger`, `RouteMap`, `DevtoolsSwitch`) |
| `…/next` | server-only | `shouldRenderDevtoolsBar(opts)`, `<DevtoolsBarSlot>` (server wrapper, lazy-loads the client bar) |
| `…/node` | plain Node | dev-server middleware: local-client marking, request log, route inventory, warm-up |
| `…/styles.css` | CSS | scoped under `[data-devtools-bar]`, themable through `--dtb-*` variables |

## `<DevtoolsBar>` props

```ts
type DevtoolsBarProps = {
  appId: string;                    // 'youdesc' | 'respect.click' | 'empatalk'; shown, and used in storage keys
  links: DevtoolsLink[];            // { href, label, devOnly?, newTab? }
  storagePrefix?: string;           // default 'dev_'
  legacyKeys?: { folded?: string }; // read once on mount, then migrated to the new key
  legacyCookies?: string[];         // extra opt-out cookie names (value `off`), read by the server gate
  user?: { email: string; plan?: string; role?: string } | null;
  locale?: { current: string; all: readonly string[]; default: string };
  switches?: DevtoolsSwitch[];      // { id, label, value, options[], onChange }; e.g. empatalk's release stage
  slots?: { status?: ReactNode; locale?: ReactNode; end?: ReactNode }; // pre-rendered server components
  features?: { requestLogger?: boolean; routeMap?: boolean; viewport?: boolean }; // default true when the node half is mounted
  placement?: { shell?: 'site' | 'app' | 'admin' }; // only for the inset/gutter, never for behaviour
};
```

## The render gate: exactly one

`shouldRenderDevtoolsBar({ mode })` on the server. It returns `false` unless **all** of these hold:
1. not the test runner (`isTest`), unless the app opts in for its dev-bar e2e
2. no opt-out cookie `devtools_bar=off`, plus whatever legacy cookie names the app passes (`legacyCookies`). respect.click's
   Playwright setup and `scripts/tools/screenshot-sections.mjs` set `dev-bar=off`, so that name must keep working.
3. mode **⟂ (ADR 0001 D3)**:
   - `dev-only`: `NODE_ENV === 'development'` (inlined at build time) **and** the `x-dev-local-client: 1`
     header, which the node half sets and which strips any client-sent copy
   - `dev-or-local-host`: the above, **or** a production build whose `Host` is a loopback or dev hostname
     (`localhost`, `127.0.0.0/8`, `[::1]`, `<app>.local`). `X-Forwarded-Host` is never trusted.

The client bar renders nothing until it has mounted. That keeps SSR and the first render identical.

## Storage keys

Through `createDevStorageKeys(prefix)`: `dev_toolbar_collapsed`, `dev_toolbar_logger`, `dev_route_map`
(local), and `dev_route_map_pending_nav`, `dev_route_autoplay` (session).
Legacy keys to migrate: youdesc `yt-manager:dev-bar-folded` (`'folded'|'open'`), respect.click
`dev-bar` (`LOCAL_STORAGE_KEYS.DEV_BAR`, `'folded'|'open'`), empatalk `empatalk_` prefix (`'1'|'0'`).

## Test ids (stable)

`devtools-bar` (root), `devtools-bar-toggle`, `devtools-bar-link-<slug>`. The old ids `dev-bar` and
`dev-bar-toggle` are used only by respect.click's unit specs (`dev-bar.spec.tsx`), not by e2e. Migrate the specs and drop the old ids, with no aliasing.

## a11y (all required)

- Root is a `<nav aria-label="Developer tools">` with `data-devtools-bar`
- Toggle is a `<button aria-expanded>` named by its visible text `dev`. No `aria-controls`, because the
  content unmounts when folded.
- Targets are the full 44px bar height. `focus-visible` outline. Link labels aren't translated.
- An in-flow spacer or body clearance, so the fixed bar never hides the page's last row
- Respects `prefers-reduced-motion`. No content shift on fold.

## Not in the package

App auth, brand config, `next-intl`, Payload, icon libraries, Tailwind, and app routes. Those belong in
the app's adapter.
