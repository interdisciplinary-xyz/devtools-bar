# @interdisciplinary/devtools-bar

Developer tools for Next.js + Payload apps in one floating launcher: links, switches, a route map and request fixes.

For apps on **Next.js, Payload CMS, TypeScript, React, Tailwind CSS and GraphQL**. A 36px launcher
beside Next's own dev indicator opens a panel with the app's developer links and switches, a route
map that visits every page for you, and suggestions for the requests each page makes (GraphQL
included). It renders on a developer's machine only, never for a real user.

**[Read the documentation →](https://interdisciplinary-xyz.github.io/devtools-bar/)**

![The API requests page on the Suggestions tab](https://raw.githubusercontent.com/interdisciplinary-xyz/devtools-bar/main/docs/images/pr-1/after-suggestions.png)

## Install

```bash
pnpm add @interdisciplinary/devtools-bar
```

Peer dependencies: `next` 15.5–16, `react` and `react-dom` 19.

## Use

```tsx
// src/app/layout.tsx
import { DevtoolsBarGate } from '@interdisciplinary/devtools-bar/next';
import { DevtoolsBarLazy } from '@interdisciplinary/devtools-bar/react/lazy';

// inside <body>:
<DevtoolsBarGate>
  <DevtoolsBarLazy appId='myapp' links={[{ label: 'Admin', href: '/admin' }]} />
</DevtoolsBarGate>;
```

Run `next dev`: the launcher appears in the bottom-right corner. A production build renders
nothing, and the bar's code loads in a chunk of its own only when the gate says yes.

## Stack integrations

| For            | Import                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------ |
| Payload CMS    | `devtoolsBarPlugin()` from `@interdisciplinary/devtools-bar/payload`: the bar in `/admin`, Admin and GraphQL links |
| Tailwind v4    | `@import '@interdisciplinary/devtools-bar/tailwind.css'`: font and colours from your theme                         |
| Tailwind v3    | `plugins: [devtoolsBar]` from `@interdisciplinary/devtools-bar/tailwind`                                           |
| GraphQL        | `graphql={{ endpoints: [...] }}` on the bar; `/graphql` paths by default                                           |
| Custom server  | `withDevRequestLog`, `withDevWarmUp` from `@interdisciplinary/devtools-bar/node`                                   |
| Source install | `withDevtoolsBar(nextConfig)` from `@interdisciplinary/devtools-bar/next/config`                                   |

## Documentation

- Guides: <https://interdisciplinary-xyz.github.io/devtools-bar/>
- Repository, configuration and entry points: <https://github.com/interdisciplinary-xyz/devtools-bar#readme>
- Security: <https://github.com/interdisciplinary-xyz/devtools-bar/security/policy>

## License

MIT, © 2026 Interdisciplinary sp. z o.o.
