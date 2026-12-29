# devtools-bar

<p align="center">
  <img src="./packages/devtools-bar/docs/images/panel-menu.png" alt="The devtools panel open above its launcher: viewport, path and user readouts, the app's links, its slots, and rows into Switches and API requests" width="300">
  <img src="./packages/devtools-bar/docs/images/route-map.png" alt="The API requests page on the Route map tab: 3 of 13 routes visited, Play and Next unvisited, and each route's visits, requests and bytes" width="480">
</p>

Developer tools for Next.js + Payload apps in one floating launcher: links, switches, a route map and request fixes.

`@interdisciplinary/devtools-bar` is one package for apps built on **Next.js, Payload CMS,
TypeScript, React, Tailwind CSS and GraphQL**. It has an integration point for each layer: a Next
config helper and gate component, a Payload plugin, a Tailwind theme mapping, and GraphQL-aware
request suggestions. It renders on a developer's machine only, never to a real user.

**Documentation: [interdisciplinary-xyz.github.io/devtools-bar](https://interdisciplinary-xyz.github.io/devtools-bar/)**, with a guide for each panel page and each stack integration.

**Status: v0.1.0, unreleased.** Published to npm from the `v0.1.0` tag; until then, install it
from a packed tarball (below). youdesc, respect.click and empatalk run it today. Expect breaking
changes before 1.0.

---

## Table of contents

1. [Why it exists](#why-it-exists)
2. [Stack](#stack)
3. [What the panel holds](#what-the-panel-holds)
4. [Quick start](#quick-start)
5. [Stack integrations](#stack-integrations)
6. [Configuration](#configuration)
7. [Never visible to a real user](#never-visible-to-a-real-user)
8. [Entry points](#entry-points)
9. [Development](#development)
10. [Documentation](#documentation)
11. [Contributing](#contributing)
12. [License](#license)

---

## Why it exists

Apps on this stack each grow their own developer bar for the same jobs: jump to `/admin` or the
design system, flip a feature switch, see the breakpoint, and watch which requests a page makes.
The copies drift apart, each with its own layout hacks to make room for a strip along the bottom
of the page.

This package does those jobs once, as a 36px launcher in a corner of the viewport, the same size
and position as Next's own dev indicator. It takes no room, so the app has nothing to pad. It
also plays through every route of the app, records what each one requests, and says what to fix,
including GraphQL operations.

What it is **not**: an analytics or monitoring tool (it sees only your own browser under
`next dev`), a replacement for the browser's network panel, or anything to ship to users.

---

## Stack

| Layer                                         | Supported                                    | Integration                                                         |
| --------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------- |
| [Next.js](https://nextjs.org/docs/)           | 15.5–16, App Router                          | `withDevtoolsBar(nextConfig)`, `<DevtoolsBarGate>`, the gate        |
| [Payload CMS](https://payloadcms.com/)        | 3                                            | `devtoolsBarPlugin()`: the bar in `/admin`, Admin and GraphQL links |
| [TypeScript](https://www.typescriptlang.org/) | 5                                            | Written in it; ships declarations                                   |
| [React](https://react.dev/)                   | 19                                           | `<DevtoolsBar>`, `<DevtoolsBarLazy>`                                |
| [Tailwind CSS](https://tailwindcss.com/)      | 4 (CSS import) or 3 (plugin), or no Tailwind | The bar's font and colours from your theme                          |
| [GraphQL](https://graphql.org/)               | Payload's `/api/graphql` or any endpoint     | Requests recorded per operation, GraphQL-specific suggestions       |
| Server                                        | `next dev` alone, or a custom `server.js`    | `./node`: the server's own requests and every `page.tsx`            |

The bar brings its own scoped CSS and inline icons: it never depends on the app's Tailwind
utilities, preflight, icon set or component library. Tailwind integration only feeds it variables.

---

## What the panel holds

Click the launcher to open the panel. Drag the launcher to any corner, or press Alt+arrow keys on
it; the corner is remembered. A badge on it counts failed requests since you last opened the API
page.

| Part         | What it does                                                                                                                                                                             |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Readouts     | Viewport size and breakpoint, the current path, the signed-in user.                                                                                                                      |
| Links        | The app's developer links. `devOnly` ones show only under `next dev`; a same-origin link whose page answers 404 or 410 is struck through with a red ✕.                                   |
| Slots        | The app's own content: a locale switcher, a status line.                                                                                                                                 |
| Switches     | Feature switches the app passes in, on a page of their own.                                                                                                                              |
| API requests | **Route map**: every route of the app (from `/sitemap.xml`, plus every `page.tsx` with the node half), which ones you visited, and what each requested. **Play** visits them one by one. |
|              | **Suggestions**: what those requests could do better, worst first, each with the route, the request and the fix (table below).                                                           |

| Suggestion    | Flags                                                                                              |
| ------------- | -------------------------------------------------------------------------------------------------- |
| Failing       | A 4xx or 5xx, a network failure, or GraphQL `errors` inside a 200                                  |
| N+1           | One request per item: `/api/posts/1`, `/2`, `/3`, or one GraphQL operation with many variable sets |
| Merge         | 3 or more separate GraphQL queries on one route                                                    |
| Waterfall     | 3 or more requests in a row, each starting when the last one ended                                 |
| Duplicate     | The same request made twice or more per visit                                                      |
| Heavy         | A response of 100 KB or more                                                                       |
| Deep          | A GraphQL selection 6 or more levels deep                                                          |
| Slow          | A response taking 800 ms or more                                                                   |
| Unnamed       | An anonymous GraphQL operation                                                                     |
| Introspection | A page asking for the GraphQL schema at runtime                                                    |

GraphQL requests are recorded per operation. The log keeps the operation's name, type and depth,
and hashes of its query and variables: never the variables or the full query text.

---

## Quick start

Install it. Once `v0.1.0` is on npm:

```bash
pnpm add @interdisciplinary/devtools-bar
```

Until then, pack it from a clone next to your app and install the tarball:

```bash
pnpm --dir ../devtools-bar/packages/devtools-bar pack --pack-destination "$PWD/vendor"
pnpm add "@interdisciplinary/devtools-bar@file:vendor/interdisciplinary-devtools-bar-0.1.0.tgz"
```

Then render it in your root layout, behind the gate:

```tsx
// src/app/layout.tsx
import { DevtoolsBarGate } from '@interdisciplinary/devtools-bar/next';
import { DevtoolsBarLazy } from '@interdisciplinary/devtools-bar/react/lazy';
import type { ReactNode } from 'react';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='en'>
      <body>
        {children}
        <DevtoolsBarGate>
          <DevtoolsBarLazy
            appId='myapp'
            storagePrefix='myapp_'
            links={[
              { label: 'Design system', href: '/design-system', devOnly: true },
            ]}
            features={{ serverRequestLog: false }}
          />
        </DevtoolsBarGate>
      </body>
    </html>
  );
}
```

That is all: run `next dev` and the launcher appears in the bottom-right corner. The gate is a
server component, so a production build renders nothing, and `DevtoolsBarLazy` loads the bar and
its stylesheet in a chunk of their own, only when the gate said yes.

Props with functions (switches with `onChange`, a signed-in user read on the client) can't cross
from a server layout: put them in a small `'use client'` adapter that renders `<DevtoolsBar>`, and
load that adapter with `next/dynamic` inside the gate.

`features={{ serverRequestLog: false }}` is for an app on plain `next dev`. With a custom
`server.js`, wrap its handler in the node half (`withDevRequestLog`, `withDevWarmUp` from
`@interdisciplinary/devtools-bar/node`) and leave the feature on: the API page then also shows the
server's own outgoing requests, and the route map lists every `page.tsx`, not only the sitemap.
The playground's [`server.js`](./apps/playground/server.js) is the reference.

---

## Stack integrations

**Next.js.** Installed from npm, the package is JavaScript and needs no config. Installed from its
git tag (TypeScript source), wrap the config so Next compiles it:

```js
// next.config.mjs
import { withDevtoolsBar } from '@interdisciplinary/devtools-bar/next/config';

export default withDevtoolsBar({
  // your config
});
```

**Payload CMS.** `/admin` renders its own `<html>`, so no app layout reaches it. The plugin mounts
the bar there, behind the same gate, with links to the admin and, when GraphQL is on, its
playground:

```ts
// payload.config.ts
import { devtoolsBarPlugin } from '@interdisciplinary/devtools-bar/payload';

export default buildConfig({
  // …
  plugins: [devtoolsBarPlugin({ appId: 'myapp', storagePrefix: 'myapp_' })],
});
```

Run `payload generate:importmap` once after adding it. In the app's own layout,
`payloadDevtoolsLinks(config)` gives the same links and `payloadDevtoolsGraphql(config)` the
GraphQL endpoint.

**Tailwind CSS.** v4: import the theme mapping after Tailwind. The bar takes your `--font-mono`
and any `--color-devtools-*` colours you define:

```css
/* globals.css */
@import 'tailwindcss';
@import '@interdisciplinary/devtools-bar/tailwind.css';

@theme {
  --color-devtools-accent: var(--color-violet-400);
}
```

v3: add the plugin, which reads `fontFamily.mono` and `colors.devtools.*`:

```js
// tailwind.config.js
import devtoolsBar from '@interdisciplinary/devtools-bar/tailwind';

export default { plugins: [devtoolsBar] };
```

**GraphQL.** Requests to any path ending in `/graphql` are recorded per operation. Name other
endpoints with `graphql={{ endpoints: ['/api/gql', /^\/v\d+\/query$/] }}`.

---

## Configuration

The props an app usually sets. The full contract, with the gate's options, storage keys, DOM hooks
and test ids, is in [`devbar-contract`](./.claude/skills/devbar-contract/SKILL.md), and the
source of truth is
[`devtools-bar.constants.ts`](./packages/devtools-bar/src/react/components/devtools-bar/devtools-bar.constants.ts).

| Prop                                 | Default           | For                                                                                                |
| ------------------------------------ | ----------------- | -------------------------------------------------------------------------------------------------- |
| `appId`                              | (required)        | The panel's title.                                                                                 |
| `links`                              | (required)        | `{ label, href, devOnly?, newTab? }[]`.                                                            |
| `storagePrefix`                      | `'dev_'`          | Namespaces the browser storage keys: `myapp_dev_toolbar_corner`, `myapp_dev_route_map`.            |
| `user`                               | hidden            | `{ email?, plan?, role? }` for the readout.                                                        |
| `switches`                           | none              | `{ id, label, value, options, onChange }[]`, on the Switches page.                                 |
| `slots`                              | none              | `{ status?, locale?, end? }`: your own React nodes in the menu.                                    |
| `features`                           | see the constants | `requestLogger`, `routeMap`, `serverRequestLog`, `viewport`, `pathname`, `user`, `launcherOffset`. |
| `graphql`                            | `/graphql` paths  | `{ endpoints }`: which requests are GraphQL.                                                       |
| `defaultCorner`                      | `'bottom-right'`  | Where the launcher starts.                                                                         |
| `zIndex`                             | `9998`            | Launcher and panel.                                                                                |
| `locale`, `locales`, `defaultLocale` | none              | So the route map treats `/pl/pricing` as `/pricing`.                                               |

Theme it from your CSS through the `--dtb-*` variables on `[data-devtools-bar]`; any rule of
yours wins over the defaults. Class names starting with `dtb-` are internal: don't target them.

---

## Never visible to a real user

Every render goes through one server-side gate, `shouldRenderDevtoolsBar()` (or the
`<DevtoolsBarGate>` component around it). It fails closed. Under `next dev` it shows the bar only to
a local client: a local `Host` by default, or, with the node half, a per-process token that a LAN
visitor can't forge. In a production build it is hidden (`mode: 'dev-only'`, the default);
`mode: 'dev-or-local-host'` also allows a local production build on loopback. A
`devtools_bar=off` cookie hides it everywhere (add your own names with `optOutCookies`), which is
how Playwright suites opt out.

Every `/__dev/*` endpoint of the node half answers 404 outside development. The repo's
`tools/check-not-shipped.mjs` scans a production build for the strings in
[`markers.json`](./packages/devtools-bar/markers.json) and fails if the bar reached an eagerly
loaded chunk; CI runs it on every pull request. The full matrix and its tests are in
[ADR 0001](./docs/decisions/0001-foundations.md) and `src/next/gate.ts`.

---

## Entry points

| Import                                          | Runs in             | Holds                                                                  |
| ----------------------------------------------- | ------------------- | ---------------------------------------------------------------------- |
| `@interdisciplinary/devtools-bar/react`         | client              | `DevtoolsBar`, test ids, breakpoints, types                            |
| `@interdisciplinary/devtools-bar/react/lazy`    | client              | `DevtoolsBarLazy`: the bar and its CSS in their own chunk              |
| `@interdisciplinary/devtools-bar/next`          | server              | `DevtoolsBarGate`, `shouldRenderDevtoolsBar`, `explainDevtoolsBarGate` |
| `@interdisciplinary/devtools-bar/next/config`   | next.config         | `withDevtoolsBar`                                                      |
| `@interdisciplinary/devtools-bar/payload`       | payload.config      | `devtoolsBarPlugin`, `payloadDevtoolsLinks`, `payloadDevtoolsGraphql`  |
| `@interdisciplinary/devtools-bar/payload/admin` | server (Payload)    | `DevtoolsBarAdmin`: what the plugin mounts                             |
| `@interdisciplinary/devtools-bar/node`          | Node, custom server | `withDevRequestLog`, `withDevWarmUp`                                   |
| `@interdisciplinary/devtools-bar/protocol`      | anywhere            | header names, `/__dev/*` paths, `createDevStorageKeys`                 |
| `@interdisciplinary/devtools-bar/styles.css`    | CSS                 | the scoped styles (`DevtoolsBarLazy` loads them already)               |
| `@interdisciplinary/devtools-bar/tailwind.css`  | CSS                 | Tailwind v4 theme mapping                                              |
| `@interdisciplinary/devtools-bar/tailwind`      | tailwind.config     | Tailwind v3 plugin                                                     |
| `@interdisciplinary/devtools-bar/markers.json`  | build tooling       | strings only the bar contains, for the leak check                      |

---

## Development

The repo holds the package, a playground app that mounts it with every feature (a **Preset**
switch in the panel shows each way of wiring it), and the documentation site.

| Path                     | Holds                                                                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `packages/devtools-bar/` | The package. `pnpm build:package` builds its npm `dist/`.                                                                     |
| `apps/docs/`             | The documentation site: Next static export, deployed to GitHub Pages with `pnpm docs:deploy`; `pnpm docs` serves it on :3200. |
| `apps/playground/`       | A Next app on <http://localhost:3100> with the node half; its home page lists every feature.                                  |
| `tools/`                 | `check-not-shipped.mjs` (the leak check), `inventory.mjs`, `apps.example.json` (copy to the gitignored `apps.local.json`).    |
| `docs/`                  | ADRs, plans, the release flow.                                                                                                |
| `.claude/`               | Agents and skills for building it. Agents start from [`CLAUDE.md`](./CLAUDE.md) and `/devbar-workflow`.                       |

```bash
pnpm install
pnpm dev
```

`pnpm dev` serves the playground. `pnpm gate` runs lint, the format check, the typecheck, the
package's tests and the branch-flow rules; the pre-push hook runs it with the package build.
There is no hosted CI: `pnpm qa` runs the whole pipeline locally and posts the result to the pull
request as a commit status. Commit with `pnpm commit` (commitizen) or any conventional commit message. Work
lands on `feat/*` branches cut from `scope/vX.Y.Z` and reaches `main` through `release/vX.Y.Z`
([release flow](./docs/process/release-manager.md)); `pnpm release:publish` publishes a tagged `main` to npm. The
contract changes only with an ADR.

---

## Documentation

| Document                                                                    | For                                                                    |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [Documentation site](https://interdisciplinary-xyz.github.io/devtools-bar/) | Guides for each part of the panel and each stack integration.          |
| [CLAUDE.md](./CLAUDE.md)                                                    | Rules for agents working in this repo.                                 |
| [devbar-contract](./.claude/skills/devbar-contract/SKILL.md)                | Every prop, gate option, storage key, DOM hook and test id.            |
| [ADR 0001: foundations](./docs/decisions/0001-foundations.md)               | One package, the gate, distribution by git tag.                        |
| [ADR 0002: floating launcher](./docs/decisions/0002-floating-launcher.md)   | Why a launcher and a panel replaced the bottom bar; the API page tabs. |
| [ADR 0003: GraphQL data layer](./docs/decisions/0003-graphql-data-layer.md) | GraphQL across the stack, and what the devtools record of it.          |
| [ADR 0004: stack package](./docs/decisions/0004-stack-package.md)           | One package for the stack, its integrations, and npm.                  |
| [Release flow](./docs/process/release-manager.md)                           | Branches, PR titles, who merges and tags.                              |

---

## Contributing

Issues and pull requests are welcome: read [CONTRIBUTING.md](./CONTRIBUTING.md) for the setup, the
branch to target and the commit format. Report security issues privately, as
[SECURITY.md](./SECURITY.md) describes. Everyone taking part follows the
[Code of Conduct](./CODE_OF_CONDUCT.md).

---

## License

[MIT](./LICENSE), © 2026 Interdisciplinary sp. z o.o.
