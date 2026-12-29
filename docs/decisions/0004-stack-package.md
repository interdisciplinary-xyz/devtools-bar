# 0004: An abstract package for the Next.js + Payload stack

Status: **accepted** (owner, 2026-12-29: "abstract package that supports stack NextJS, PayloadCMS,
TypeScript, React, TailwindCSS, GraphQL", in v0.1.0, published to npm)
Date: 2026-12-29

## Context

v0.1.0 was built to replace the developer bars of three apps (youdesc, respect.click, empatalk).
Its code was already app-agnostic (ADR 0001, non-negotiable 3), but its documentation, the
playground's profiles, some option names and many comments were written around those three apps,
and every app wired the same pieces by hand: `transpilePackages`, a gate-plus-lazy mount file, a
Payload `admin.components.header` wrapper, and its own copy of the Payload links. The repository is
now public (MIT), and the owner wants one package for the whole stack: Next.js, Payload CMS,
TypeScript, React, Tailwind CSS and GraphQL.

## Decision

### D1. The package targets the stack, not three apps

The README, the docs site, the package description and the playground present it as developer
tools for that stack. The three apps are users of it, named as examples, never as its scope. The
playground's per-app profiles become stack presets.

### D2. One integration entry point per layer of the stack

| Layer | Entry point | Adds |
| --- | --- | --- |
| Next.js | `./next`, `./next/config` | `<DevtoolsBarGate>` (`./next`), a server component that renders its children only when the gate says yes; `withDevtoolsBar(nextConfig)` (`./next/config`, plain JavaScript so `next.config` can load it) adds the package to `transpilePackages` when it is installed as source. |
| Payload CMS | `./payload` | `devtoolsBarPlugin(options)`, a Payload plugin that mounts the bar in `/admin` (`admin.components.header`), and `payloadDevtoolsLinks(config)`, the Admin and GraphQL links of a Payload config. |
| Tailwind CSS | `./tailwind.css` (v4), `./tailwind` (v3 plugin) | The bar's font and colours from the app's Tailwind theme (`--font-mono`, `--color-devtools-*`). The bar still ships its own scoped CSS and never depends on the host's. |
| GraphQL | `graphql` prop on `DevtoolsBar` | Which URLs are GraphQL endpoints (default: any path ending in `/graphql`). |
| React, TypeScript | `./react` | Unchanged. The package is written in TypeScript and ships declarations. |

The Payload entry point does not import `payload`: it types the config structurally, so an app
without Payload never installs it.

### D3. No app-specific code in the package

Option names, defaults and comments name no app. `legacyOptOutCookies` becomes `optOutCookies`;
the old name keeps working as a deprecated alias until 1.0.

### D4. Published to npm

`@interdisciplinary/devtools-bar` is published to npm on each `v*` tag, compiled to JavaScript
with declarations (`dist/`), so an app installs it like any package and needs no
`transpilePackages`. The repository's own workspace still resolves `src/` (pnpm's
`publishConfig.exports` swaps the paths when packing). Installing from the git tag keeps working
as before (ADR 0001 D4), with `withDevtoolsBar` adding `transpilePackages`.

## Consequences

- New public API: `withDevtoolsBar`, `DevtoolsBarGate`, `devtoolsBarPlugin`,
  `payloadDevtoolsLinks`, the Tailwind files, the `graphql` prop and `optOutCookies`. Each is in
  the contract skill.
- The three apps can delete their admin wrappers and mount files in favour of the plugin and the
  gate component; nothing forces them to, since the old wiring keeps working.
- Publishing needs an npm account that owns the `@interdisciplinary` scope. A maintainer
  publishes with `pnpm release:publish` from their own `npm login` (no hosted CI, no `NPM_TOKEN`;
  docs/process/release-manager.md). Until then the tag install stays the documented path.
