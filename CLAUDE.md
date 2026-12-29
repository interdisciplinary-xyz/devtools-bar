# devtools-bar

One developer-tools package, `@interdisciplinary/devtools-bar`, for apps on Next.js, Payload CMS,
TypeScript, React, Tailwind CSS and GraphQL (ADR 0004), published to npm. youdesc, respect.click and
empatalk use it; none of them may leak into the package (non-negotiable 3).

The apps' repos on this machine, their old bars and their mount points live in `tools/apps.local.json`. It is
local and gitignored (this repo is public); `tools/apps.example.json` shows its shape. Tools and agents
read it, so don't hard-code paths, and keep app-internal paths out of committed files.

## Layout

```
packages/devtools-bar/   the shared package @interdisciplinary/devtools-bar (react, next, node, protocol, styles.css)
apps/playground/         Next app that mounts the bar with every feature; profile switch per consumer app
tools/                   inventory.mjs, check-not-shipped.mjs, apps.example.json, harness/ (pr-base rule),
                         qa/ (pnpm qa, qa:check), release/ (release:publish, docs:deploy)
docs/process/            release-manager.md: the branch and release flow
docs/decisions/          ADRs. Write one before you change the contract.
.claude/agents/          devbar-architect, devbar-engineer, devbar-ship-gate, release-manager
                         (+ maintainers only, in .claude/agents/local-*: devbar-integrator, devbar-parity-auditor)
.claude/skills/          devbar-workflow (start here), devbar-contract, devbar-ship-check
                         (+ maintainers only, in .claude/skills/local-*: devbar-inventory, devbar-integrate)
```

## Commands

```bash
pnpm dev                 # playground on http://localhost:3100 with the node half (custom server.js)
pnpm gate                # lint + format + typecheck + tests + harness tests (pre-push adds build:package)
pnpm qa                  # the whole pipeline, locally; posts local-qa + pr-base statuses (no GitHub Actions)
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
   the local inventory (`node tools/inventory.mjs`) and either works in the package or is dropped by an ADR.
3. **App-agnostic package.** No app's auth, brand, locale, icon set or name inside the package, not
   even in comments or test fixtures. Those arrive as props or slots, through an adapter that lives
   in the app. Stack integrations (`./next`, `./payload`, Tailwind, GraphQL) are generic.
4. **Style without depending on the host's CSS stack.** The apps use Tailwind 3, Tailwind 4 and
   plain CSS. The package ships its own scoped CSS.
5. **Consumer repos are product repos with the same flow.** In an app, cut `feat/devtools-bar` from
   that app's current `scope/vX.Y.Z` and PR into it. Never commit on or push to `main` / `release/*`, never force-push, and never touch production env or Stripe
   keys. The `guard-consumer-repos` hook enforces this. Follow each repo's own `CLAUDE.md` / `AGENTS.md`
   and commit conventions (all three use commitlint conventional commits).
6. Commit or push only when the user asks.
