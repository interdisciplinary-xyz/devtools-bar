# devtools-bar

One developer bar, `@interdisciplinary/devtools-bar`, shared by three apps. Today each app has its
own copy, and the copies have drifted apart.

| app               | repo on disk                                                  | today                                                                                                                          |
| ----------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **youdesc**       | `~/Code/youtube-manager` (gh `interdisciplinary-xyz/youdesc`) | `src/domains/brand/components/dev-bar` + `admin-dev-bar`, gate `src/lib/routes/dev-host.ts`                                    |
| **respect.click** | `~/Code/respect.click`                                        | `src/domains/layout/components/dev-bar` + `dev-bar-slot`, gate `src/lib/server/dev-host.ts`                                    |
| **empatalk**      | `~/Code/empatalk-app` (monorepo, web in `apps/web`)           | package `packages/dev-toolbar` (`@interdisciplinary/dev-toolbar`) + adapter `apps/web/src/app/(frontend)/dev-toolbar-with-app` |

`tools/apps.json` is the single source for these paths. Tools and agents read it, so don't hard-code paths.

## Layout

```
packages/devtools-bar/   the shared package @interdisciplinary/devtools-bar (react, next, node, protocol, styles.css)
apps/playground/         Next app that mounts the bar with every feature; profile switch per consumer app
tools/                   inventory.mjs, check-not-shipped.mjs, apps.json, harness/ (pr-base rule)
docs/process/            release-manager.md: the branch and release flow
docs/inventory.md        generated feature/gating matrix of the three current bars (baseline)
docs/decisions/          ADRs. Write one before you change the contract.
.claude/agents/          devbar-architect, devbar-engineer, devbar-integrator,
                         devbar-parity-auditor, devbar-ship-gate, release-manager
.claude/skills/          devbar-workflow (start here), devbar-contract, devbar-inventory,
                         devbar-integrate, devbar-ship-check
```

## Commands

```bash
pnpm dev                 # playground on http://localhost:3100 with the node half (custom server.js)
pnpm gate                # typecheck + package tests + pr-base rule tests (also the pre-push hook)
pnpm build && pnpm start # local production build of the playground
```

## Branches and releases

The flow is `feat/<slug> → scope/vX.Y.Z → release/vX.Y.Z → main`, the same as youdesc, respect.click
and empatalk. The full rules are in `docs/process/release-manager.md`. In short: work on a feature branch
cut from the current `scope/vX.Y.Z`. PR titles are `devtools-bar - <branch>`. Use merge commits, not squash. The first commit on a scope pins
the version in both `package.json` files. Michał merges into `release/*` and `main` and tags.
Agents never push to either of them.

## Workflow

Run `/devbar-workflow` to start. Its order is: **inventory → contract (ADR) → build package → integrate
one app at a time → parity audit → ship gate**. Do one app per branch and one PR per app.

## Non-negotiables

1. **Never visible to a real user.** Every render decision goes through the package's single gate
   (see the `devbar-contract` skill). A deployment must never render the bar.
2. **No feature regresses.** Before an app's old bar is deleted, everything it does is listed in
   `docs/inventory.md` and either works in the package or is dropped by an ADR.
3. **App-agnostic package.** No app's auth, brand, locale or icon set inside the package. Those
   arrive as props or slots, through an adapter that lives in the app.
4. **Style without depending on the host's CSS stack.** The apps use Tailwind 3, Tailwind 4 and
   plain CSS. The package ships its own scoped CSS.
5. **Consumer repos are product repos with the same flow.** In an app, cut `feat/devtools-bar` from
   that app's current `scope/vX.Y.Z` and PR into it. Never commit on or push to `main` / `release/*`, never force-push, and never touch production env or Stripe
   keys. The `guard-consumer-repos` hook enforces this. Follow each repo's own `CLAUDE.md` / `AGENTS.md`
   and commit conventions (all three use commitlint conventional commits).
6. Commit or push only when the user asks.
