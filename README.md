# devtools-bar

<p align="center">
  <img src="./packages/devtools-bar/docs/images/panel-menu.png" alt="The devtools panel open above its launcher: viewport, path and user readouts, the app's links, its slots, and rows into Switches and API requests" width="300">
  <img src="./packages/devtools-bar/docs/images/route-map.png" alt="The API requests page on the Route map tab: 3 of 13 routes visited, Play and Next unvisited, and each route's visits, requests and bytes" width="480">
</p>

Developer tools for Next.js + Payload apps in one floating launcher: links, switches, a route map and request fixes.

The package is `@interdisciplinary/devtools-bar`, in [`packages/devtools-bar`](./packages/devtools-bar).
The documentation site is <https://interdisciplinary-xyz.github.io/devtools-bar/>.
It replaces the three developer bars that youdesc, respect.click and empatalk each kept their own
copy of, and renders on a developer's machine only, never to a real user.

**Status: v0.1.0, unreleased.** All three apps run it from a vendored tarball until `v0.1.0` is
tagged. Open decisions: [ADR 0001](./docs/decisions/0001-foundations.md) D3 (accept the per-app
gate) and D4 (distribution).

---

## Table of contents

1. [Why it exists](#why-it-exists)
2. [Stack](#stack)
3. [What the panel holds](#what-the-panel-holds)
4. [Quick start](#quick-start)
5. [Configuration](#configuration)
6. [Never visible to a real user](#never-visible-to-a-real-user)
7. [Entry points](#entry-points)
8. [Development](#development)
9. [Documentation](#documentation)
10. [Contributing](#contributing)
11. [License](#license)

---

## Why it exists

Each app had grown its own bar for the same jobs: jump to `/admin` or the design system, flip a
feature switch, see the breakpoint, and watch which requests a page makes. The three copies drifted
apart, each with its own layout hacks to make room for a strip along the bottom of the page.

This package does those jobs once, as a 36px launcher in a corner of the viewport, the same size
and position as Next's own dev indicator. It takes no room, so the app has nothing to pad. It
also plays through every route of the app, records what each one requests, and says what to fix.

What it is **not**: an analytics or monitoring tool (it sees only your own browser under
`next dev`), a replacement for the browser's network panel, or anything to ship to users. It is
built for these three apps first, so its API follows their needs; other Next.js apps are welcome to
use it, but expect breaking changes before 1.0.

---

## Stack

| Supports                                                            | Tests                                                         | Tools                                                                                 |
| ------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [Next.js](https://nextjs.org/docs/) 15.5–16, App Router             | [Vitest](https://vitest.dev/)                                 | [TypeScript](https://www.typescriptlang.org/), shipped as source                      |
| [React](https://react.dev/) 19                                      | [happy-dom](https://github.com/capricorn86/happy-dom)         | [pnpm](https://pnpm.io/) workspaces                                                   |
| [Payload CMS](https://payloadcms.com/) 3 (admin header slot)        | [Playwright](https://playwright.dev/), against the playground | [Husky](https://typicode.github.io/husky/) + [Commitlint](https://commitlint.js.org/) |
| [Tailwind CSS](https://tailwindcss.com/) 3 or 4, or plain CSS       |                                                               | [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version)  |
| [GraphQL](https://graphql.org/) requests (Payload's `/api/graphql`) |                                                               | [ESLint](https://eslint.org/) + [Prettier](https://prettier.io/), lint-staged         |
| `next dev` alone, or a custom `server.js` with the node half        |                                                               | [Commitizen](https://github.com/commitizen/cz-cli)                                    |

The package brings its own scoped CSS and inline icons: it does not depend on the app's Tailwind,
icon set or component library. The apps today: youdesc (Next 16, Payload 3, Tailwind 4),
respect.click (Next 15.5, Payload 3, Tailwind 4) and empatalk (Next 15.5, Payload 3, Tailwind 3).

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

`v0.1.0` isn't tagged yet, so for now an app installs a packed tarball. From the app's root, with
`devtools-bar` cloned next to it:

```bash
pnpm --dir ../devtools-bar/packages/devtools-bar pack --pack-destination "$PWD/vendor"
pnpm add "@interdisciplinary/devtools-bar@file:vendor/interdisciplinary-devtools-bar-0.1.0.tgz"
```

Commit the tarball (the apps add the commit's short sha to its name). Once `v0.1.0` is tagged, the
dependency becomes `github:interdisciplinary-xyz/devtools-bar#v0.1.0&path:/packages/devtools-bar`.

The package ships TypeScript source, so Next has to compile it:

```js
// next.config.mjs
export default {
  transpilePackages: ['@interdisciplinary/devtools-bar'],
};
```

Then three small files. The adapter is the only place that knows your app: links, user, switches.

```tsx
// src/devtools/devtools-adapter.tsx
'use client';

import '@interdisciplinary/devtools-bar/styles.css';
import { DevtoolsBar } from '@interdisciplinary/devtools-bar/react';

export default function DevtoolsAdapter() {
  return (
    <DevtoolsBar
      appId='myapp'
      storagePrefix='myapp_'
      links={[
        { label: 'Admin', href: '/admin' },
        { label: 'Design system', href: '/design-system', devOnly: true },
      ]}
      features={{ serverRequestLog: false }}
    />
  );
}
```

```tsx
// src/devtools/devtools-lazy.tsx
'use client';

import dynamic from 'next/dynamic';

// Its own chunk: a page whose gate says no never downloads the bar or its CSS.
export const DevtoolsLazy = dynamic(() => import('./devtools-adapter'), {
  ssr: false,
});
```

```tsx
// src/devtools/devtools-mount.tsx: render it in your root layout's <body>
import 'server-only';

import { shouldRenderDevtoolsBar } from '@interdisciplinary/devtools-bar/next';

import { DevtoolsLazy } from './devtools-lazy';

export async function DevtoolsMount() {
  return (await shouldRenderDevtoolsBar()) ? <DevtoolsLazy /> : null;
}
```

`features={{ serverRequestLog: false }}` is for an app on plain `next dev`. With a custom
`server.js`, wrap its handler in the node half instead and leave the feature on: the API page then
also shows the server's own outgoing requests, and the route map lists every `page.tsx`, not only
the sitemap. The playground's [`server.js`](./apps/playground/server.js) is the reference,
and empatalk's `apps/web/server.js` uses the same shape.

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
| `defaultCorner`                      | `'bottom-right'`  | Where the launcher starts.                                                                         |
| `zIndex`                             | `9998`            | Launcher and panel. youdesc uses 40, below its header and dialogs.                                 |
| `locale`, `locales`, `defaultLocale` | none              | So the route map treats `/pl/pricing` as `/pricing`.                                               |

Theme it from the app's CSS through the `--dtb-*` variables on `[data-devtools-bar]`.
Class names starting with `dtb-` are internal: don't target them.

---

## Never visible to a real user

Every render goes through one server-side gate, `shouldRenderDevtoolsBar()`. It fails closed.
Under `next dev` it shows the bar only to a local client: a local `Host` by default, or, with the
node half, a per-process token that a LAN visitor can't forge. In a production build it is hidden
(`mode: 'dev-only'`, the default); `mode: 'dev-or-local-host'` also allows a local production
build on loopback. A `devtools_bar=off` cookie hides it everywhere, which is how Playwright suites
opt out.

Every `/__dev/*` endpoint of the node half answers 404 outside development. The repo's
`tools/check-not-shipped.mjs` scans a production build for the strings in
[`markers.json`](./packages/devtools-bar/markers.json) and fails if the bar reached an eagerly loaded chunk; empatalk
runs its own copy as `pnpm check:dev-toolbar-prod`. The full matrix and its tests are in
[ADR 0001](./docs/decisions/0001-foundations.md) and `src/next/gate.ts`.

---

## Entry points

| Import                                         | Runs in             | Holds                                                                 |
| ---------------------------------------------- | ------------------- | --------------------------------------------------------------------- |
| `@interdisciplinary/devtools-bar/react`        | client              | `DevtoolsBar`, test ids, breakpoints, types                           |
| `@interdisciplinary/devtools-bar/react/lazy`   | client              | `DevtoolsBarLazy`: the bar alone in its own chunk                     |
| `@interdisciplinary/devtools-bar/next`         | server              | `shouldRenderDevtoolsBar`, `explainDevtoolsBarGate` (with the reason) |
| `@interdisciplinary/devtools-bar/node`         | Node, custom server | `withDevRequestLog`, `withDevWarmUp`                                  |
| `@interdisciplinary/devtools-bar/protocol`     | anywhere            | header names, `/__dev/*` paths, `createDevStorageKeys`                |
| `@interdisciplinary/devtools-bar/styles.css`   | CSS                 | the scoped styles                                                     |
| `@interdisciplinary/devtools-bar/markers.json` | build tooling       | strings only the bar contains, for the leak check                     |

---

## Development

The repo holds the package and a playground app that mounts it with every feature, with a
**Profile** switch in the panel for youdesc's, respect.click's and empatalk's configuration.

| Path                     | Holds                                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `packages/devtools-bar/` | The package.                                                                                                         |
| `apps/docs/`             | The documentation site: Next static export, deployed to GitHub Pages; `pnpm docs` serves it on :3200.                |
| `apps/playground/`       | A Next app on <http://localhost:3100> with the node half; its home page lists every feature.                         |
| `tools/`                 | `check-not-shipped.mjs` (the leak check), `inventory.mjs`, `apps.example.json` (copy to the gitignored `apps.json`). |
| `docs/`                  | ADRs, plans, the release flow.                                                                                       |
| `.claude/`               | Agents and skills for building it. Agents start from [`CLAUDE.md`](./CLAUDE.md) and `/devbar-workflow`.              |

```bash
pnpm install
pnpm dev
```

`pnpm dev` serves the playground. `pnpm gate` runs lint, the format check, the typecheck, the
package's tests and the branch-flow rules; it is also the pre-push hook, and CI runs it on every pull
request. Commit with `pnpm commit` (commitizen) or any conventional commit message. Work lands on `feat/*` branches cut from
`scope/vX.Y.Z` and reaches `main` through `release/vX.Y.Z`
([release flow](./docs/process/release-manager.md)). The contract changes only with an ADR.

---

## Documentation

| Document                                                                    | For                                                                    |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [CLAUDE.md](./CLAUDE.md)                                                    | Rules for agents working in this repo.                                 |
| [devbar-contract](./.claude/skills/devbar-contract/SKILL.md)                | Every prop, gate option, storage key, DOM hook and test id.            |
| [ADR 0001: foundations](./docs/decisions/0001-foundations.md)               | One package, the gate, distribution by git tag.                        |
| [ADR 0002: floating launcher](./docs/decisions/0002-floating-launcher.md)   | Why a launcher and a panel replaced the bottom bar; the API page tabs. |
| [ADR 0003: GraphQL data layer](./docs/decisions/0003-graphql-data-layer.md) | GraphQL across the stack, and what the devtools record of it.          |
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
