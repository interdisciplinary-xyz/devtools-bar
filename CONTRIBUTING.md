# Contributing

Thanks for helping. Issues and pull requests are welcome; the maintainers decide what ships, and a
change to the package's contract needs an ADR first.

## Set up

Node 22 and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev
```

`pnpm dev` starts the playground on <http://localhost:3100>, a Next app that mounts the bar with every
feature. `pnpm docs` serves the documentation site (`apps/docs`) on <http://localhost:3200>.

## Make a change

1. Open an issue first for anything bigger than a fix, so the approach can be agreed.
2. Branch from the current `scope/vX.Y.Z` branch (not `main`): `feat/<slug>` or `fix/<slug>`.
3. Keep the package app-agnostic: no app's auth, brand, locale or icons inside it. They arrive as
   props or slots.
4. Changing an entry point, a prop, the gate or the wire format? Write an ADR in `docs/decisions/` first.
5. Add or update tests next to the code (`*.test.ts`).
6. Run `pnpm gate`: lint, format check, typecheck, tests. The pre-push hook runs it too. This
   repository has no hosted CI; a maintainer runs `pnpm qa` on your PR's head, and its result shows
   on the PR as the `local-qa` status.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/), checked by commitlint. `pnpm commit`
walks you through one with commitizen. Examples: `feat(react): …`, `fix(gate): …`, `docs: …`.

Formatting is automatic: lint-staged runs ESLint and Prettier on staged files before each commit.

## Pull requests

- Target the `scope/vX.Y.Z` branch your branch was cut from. CI rejects other bases.
- Title: `devtools-bar - <branch-name>`.
- Say what changed and why, and attach a screenshot for anything visible.
- Maintainers merge with merge commits, then release through `release/vX.Y.Z` → `main`
  ([release process](docs/process/release-manager.md)).

## Code of conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
