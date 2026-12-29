# 0001: Foundations of the unified devtools bar

Status: **proposed** (D1, D2 and D5 are implemented in v0.1.0. D3 is implemented as option (c), awaiting the owner's acceptance. D4 is open)
Date: 2026-12-28
Baseline: the inventory of the three old bars (generated locally by `tools/inventory.mjs`)

## Context

There are three bars. respect.click's is a port of youdesc's. empatalk's has already been
extracted into a package with protocol, react, next and node halves. They now disagree on
features, gating, styling and storage.

## Decisions

### D1. Seed from empatalk's package. *Recommended*

Start from empatalk's `packages/dev-toolbar`. It is already package-shaped, has a protocol
file and a Node half (request log, route inventory, local-client marking), and carries most features:
request logger, route map/autoplay, viewport/breakpoint, user readout, switches.

Port these in from the other two apps:
- `devOnly` links (respect.click)
- a server-side host gate that works on a local `next start` (youdesc, respect.click)
- Payload `/admin` mounting through `admin.components` (youdesc, respect.click)
- an opt-out cookie, and the bar off under the test flag (respect.click)
- a status slot (youdesc)
- 44px full-height targets, the toggle as an `aria-expanded` button named by visible text, and a `<nav aria-label>` (youdesc a11y work)

### D2. Self-contained styling and icons. *Recommended*

Ship scoped plain CSS (for example `[data-devtools-bar] …`, or a CSS module the consumer imports
once), with no Tailwind classes. Use inline SVG icons and drop the `lucide-react` peer dependency.
**Why:** the consumers run Tailwind 3, Tailwind 4 and plain CSS. Tailwind classes inside a package
need each host's content scanning configured, and break across major versions.

### D3. Gate policy. **OPEN: owner decides**

The apps disagree:
- **empatalk:** `NODE_ENV === 'development'` *and* a local-client header set by the dev server. The bar
  is dropped from production bundles at compile time, and `check-not-shipped` proves it.
- **youdesc / respect.click:** they also show on a **local production build** (`next start` on
  localhost), using `Host`-header checks. So the bar's code ships to production as a lazy chunk and is
  only gated at runtime.

Options:
- (a) Dev-only everywhere. This is the strictest, and the leak check works in every app. You lose the bar
  on local prod builds.
- (b) A runtime host gate everywhere. The code ships as a lazy chunk. `check-not-shipped` has to change
  from "no markers" to "markers only in a chunk that nothing loads".
- (c) Configurable per app: `gate: 'dev-only' | 'dev-or-local-host'`, with the leak check following the
  same setting.

**Implemented in v0.1.0 as (c):** `mode` and `localClient` options on `decideDevtoolsBar`, with each app's
settings in `apps/playground/src/devtools/profiles.ts`.

Recommendation: **(c)** with `dev-only` as the default. It keeps empatalk's guarantee and keeps the
other two apps' current behaviour, which some of their existing e2e/a11y tests rely on.

### D4. Distribution. **OPEN: owner decides**

- (a) A pnpm git dependency,
  `github:interdisciplinary-xyz/devtools-bar#v0.1.0&path:/packages/devtools-bar`. This is the simplest.
  The `&path:/packages/devtools-bar` selector (pnpm ≥ 9) is required: this repo is a workspace, and a
  bare `github:interdisciplinary-xyz/devtools-bar#v0.1.0` installs the workspace root, not the package.
  Vercel needs read access to the repo.
- (b) GitHub Packages (a private npm scope). This gives proper semver ranges. Every consumer and Vercel
  needs an `NPM_TOKEN`.
- (c) `link:` / `file:` local paths. Fine for iterating locally, but it breaks CI and Vercel. Only use it
  through `pnpm link` during development.

Recommendation: **(a)** while there are three consumers, then move to (b) if versioning starts to hurt.

### D5. Name and storage-key continuity

- Package: `@interdisciplinary/devtools-bar`. empatalk's `@interdisciplinary/dev-toolbar` becomes
  a re-export until it is removed.
- Each app passes its legacy key (`yt-manager:dev-bar-folded`, respect's `dev-bar`,
  `empatalk_dev_toolbar_collapsed`, and so on) through `storagePrefix` / `legacyKeys`. That way a
  developer's fold state survives the migration. respect.click's opt-out cookie `dev-bar=off` is also
  honoured, through `legacyCookies`.

## Consequences

- empatalk is integrated last. It already has the package, so its migration is mostly a rename,
  which makes it the riskiest place to discover a regression late.
- respect.click goes first. It is the smallest bar, and its spec tests (`dev-bar.spec.tsx`,
  `dev-bar-slot.spec.tsx`) give a ready parity harness.
