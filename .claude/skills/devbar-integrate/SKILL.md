---
name: devbar-integrate
description: >-
  Per-app playbook for replacing youdesc's, respect.click's or empatalk's own dev bar with
  @interdisciplinary/devtools-bar: where the old code lives, where to mount, which tests guard
  it, which legacy keys and ids to carry over, and app-specific traps. Use when integrating,
  or when asked "how do I add the shared bar to <app>?".
---

# Integrating the shared bar into an app

## Common steps

1. Branch: each app uses `feat → scope/vX.Y.Z → release → main` (its `docs/process/release-manager.md`).
   Cut `feat/devtools-bar` from the app's **current `scope/vX.Y.Z`** and PR into it. Never into `main` or `release/*`.
2. Dependency: a tagged devtools-bar release (ADR 0001 D4), for example
   `github:interdisciplinary-xyz/devtools-bar#vX.Y.Z&path:/packages/devtools-bar` (pnpm ≥ 9; without
   `&path:` pnpm installs the workspace root). Before a tag exists,
   iterate with `pnpm link ~/Code/devtools-bar/packages/devtools-bar` and **don't commit the link**.
3. Next: add the package to `transpilePackages` if it ships TS source, and import
   `@interdisciplinary/devtools-bar/styles.css` once in each shell's root layout.
4. Adapter: `<app>/…/devtools-bar-with-app/` passes the app's user, locale, links and switches.
5. Mount through the package's `<DevtoolsBarSlot>` in every shell, including Payload `admin.components`.
   Then regenerate Payload's import map (respect.click has `pnpm generate:importmap`; elsewhere use
   `pnpm payload generate:importmap`).
6. Carry over legacy keys and test ids. Then delete the old bar and anything only it used.
7. Run the app's checks (listed below), then hand off to `devbar-parity-auditor` and `devbar-ship-gate`.

## respect.click (`~/Code/respect.click`): first

- Old: `src/domains/layout/components/dev-bar/` (bar, plain CSS, lazy), `dev-bar-slot/` (server gate),
  `src/lib/server/dev-host.ts` (`onDevHost`: test flag off → cookie `COOKIE_KEYS.DEV_BAR=off` → non-prod →
  local host). `src/constants/ui.ts` holds `COOKIE_KEYS.DEV_BAR = 'dev-bar'` (the opt-out cookie, `off` hides the bar)
  and `LOCAL_STORAGE_KEYS.DEV_BAR = 'dev-bar'` (fold state). Pass both as legacy names.
- Mounts: `src/app/[locale]/layout.tsx`, `src/app/(api-docs)/layout.tsx`,
  `payload.config.ts` → `admin.components.header` → `…/dev-bar-slot#DevBarSlot`.
- Guards: `dev-bar.spec.tsx`, `dev-bar-slot.spec.tsx`, `src/lib/server/dev-host.spec.ts`, and
  `scripts/tools/screenshot-sections.mjs`, which sets the `dev-bar=off` cookie. No e2e uses the test ids.
- Links: Admin, Design system, Test check, API docs (devOnly), Emails (devOnly).
- Checks: `pnpm test:types`, `pnpm standard:lint`, `pnpm test:unit`, `pnpm knip:gate`,
  `pnpm audit:domains --strict`.
- Traps: the comment in `dev-bar-slot` says to import by **direct path, not the layout barrel**, or the
  admin and API-docs bundles pull in Firebase and auth. The auto-mode rules forbid force-pushing
  `main` and touching `STRIPE_LIVE_*` or `APP_ENV=production` / `VERCEL_ENV=production`.

## youdesc (`~/Code/youtube-manager`): second

- Old: `src/domains/brand/components/dev-bar/`, `admin-dev-bar/`, and the gate
  `src/lib/routes/dev-host.ts` (`NODE_ENV==='development'` **or** a loopback/`youdesc.local` Host).
  Constants `DEV_BAR_HEIGHT`, `DEV_BAR_CLEARANCE`, `CHROME_GUTTER` live in `src/domains/ui`.
- Mounts: `src/app/(app)/layout.tsx` (body clearance + `<DevBar status locale>`), `src/app/(public)/layout.tsx`
  (`site` gutter), and `src/payload.config.ts` admin components → `AdminDevBar`.
- Slots: `status` (assist status) and `locale` (`LocaleSwitcher`, an async server component, so it is
  passed pre-rendered).
- Links: Admin, Brand voice, Design system, Test check.
- Guards: `dev-bar.test.ts` (it measures widths at 320px, so keep the overflow-x scroll), `app-header.test.ts`,
  `app-nav.test.ts`, `locale-switcher.test.ts`, `e2e/**/suggestions.e2e.ts`.
- Traps: the repo is on Next **16**, so check the package's peer range. Many worktrees exist
  (`~/Code/youtube-manager-*`), and `youtube-manager-dev-bar` is an older (v0.17) worktree, not the
  target. Work in `~/Code/youtube-manager`. Domain boundary lint: `brand` may import `ui`, so put the adapter in `brand`.

## empatalk (`~/Code/empatalk-app`, web in `apps/web`): last

- Old: the package `packages/dev-toolbar` (`@interdisciplinary/dev-toolbar`), the adapter
  `apps/web/src/app/(frontend)/dev-toolbar-with-app/`, the mount `provider-tree.tsx` (dynamic import inside a
  `NODE_ENV` branch), the leak check `scripts/tools/check-dev-toolbar-not-shipped.mjs`, and `server.js`, which
  uses `./node`.
- Migration is mostly a rename: point the adapter at `@interdisciplinary/devtools-bar`, keep
  `storagePrefix: 'empatalk_'`, and keep the `product-stage` switch. Then either delete `packages/dev-toolbar`
  or reduce it to a re-export for one release.
- Links: CMS, Design system (`/design-system/`, Storybook served by `server.js`), Test check, API docs, Health.
- Checks: `turbo` typecheck, lint and test:unit across `packages/*`, plus the release-gates e2e
  `apps/web/src/domains/e2e/release-gates.spec.ts`. After `pnpm build`, run both the app's leak check and
  `tools/check-not-shipped.mjs --app empatalk`.
- Traps: the `package-boundary-gate` and `monorepo-migration-lead` agents in that repo have opinions,
  so read them. `pnpm-workspace.yaml` uses `catalog:` versions.
