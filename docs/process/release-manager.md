---
status: canonical
verified: 2026-12-29
owner: release-manager
scope:
  [
    .husky,
    .versionrc.json,
    commitlint.config.mjs,
    package.json,
    packages/devtools-bar/package.json,
    tools/qa,
    tools/release,
    tools/harness/pr-base.mjs,
    .claude/hooks/pr-base.mjs,
    .claude/hooks/guard-consumer-repos.mjs,
  ]
summary: Branch flow feat → scope → release → main, PR titles, pin-at-cut, Conventional Commits, local QA with no GitHub Actions, releasing and publishing a package version, and how consumer apps pick a version up
---

# Branching, release and changelog policy

Adopted on 2026-12-28 from youdesc's `docs/process/release-manager.md` (itself from City Turfer and
Przyciągnij Wspomnienia), the flow respect.click and empatalk use as well. It's cut down for a
library: there is no production deploy, so a release means a **tagged package version** that the
three apps can install.

Repository: `interdisciplinary-xyz/devtools-bar` (public). The `release-manager` agent runs this
process (`claude --agent release-manager`). Michał merges into `release/*` and `main`.

## Flow

```
feat/<slug>  ─PR→  scope/vX.Y.Z  ─PR→  release/vX.Y.Z  ─PR→  main  ─→  tag vX.Y.Z (the version apps install)
                                                                   ─→  main merged down into the next scope
```

| Branch | Purpose | Gate before it moves on |
| --- | --- | --- |
| `feat/<slug>`, `fix/<slug>`, `chore/<slug>`, `test/<slug>`, `docs/<slug>` | One change or one area. **Cut from and PR into the current `scope/vX.Y.Z`.** | `pnpm qa` green on the head (the PR's `local-qa` and `pr-base` statuses), `devbar-ship-gate` when the bar's behaviour changes (maintainers also run their local `devbar-parity-auditor`). |
| `scope/vX.Y.Z` | Integration branch for the version, and the target of every feature branch. | Every feature PR merged, and `pnpm qa` green on the merged head. |
| `release/vX.Y.Z` | Stabilisation: the playground checked by hand in a browser, the ship check, last fixes. No new scope. | The release checklist (below) on the release head. |
| `main` | What consumers may install. Only release merges and hotfixes. | Michał merges by hand, then tags. |

`release/vX.Y.Z` and `scope/vX.Y.Z` are both cut from `main` when the scope opens, so the
scope → release PR shows exactly what the version adds.

## Hard rules

1. **Work against the current `scope/vX.Y.Z`.** Feature branches PR into scope, never into
   `release/*` or `main`. Run `git config branch.<name>.gh-merge-base scope/vX.Y.Z` so `gh pr create`
   targets it.
2. **`scope/*` targets `release/*`, and `release/*` targets `main`.** This is enforced by one rule,
   `tools/harness/pr-base.mjs`, in two places: the `pr-base` commit status that `pnpm qa` posts and the `.claude/hooks/pr-base.mjs`
   hook on `gh pr create` / `gh pr edit --base`.
3. **Michał merges into `release/*` and `main`, by hand.** No agent pushes to them, merges into them
   or tags. `.claude/hooks/guard-consumer-repos.mjs` refuses `git push` to `main` or `release/*`, and any force-push.
4. **PR titles are `devtools-bar - <branch-name>`** (for example `devtools-bar - feat/unified-package`).
   What changed goes in the PR body.
5. **Merge commits, not squash**, so the Conventional Commits survive into the changelog. A scope →
   release PR opens as a **draft**.
6. **Pin at cut.** The first commit on `scope/vX.Y.Z` sets `version` to `X.Y.Z` in **both**
   `package.json` and `packages/devtools-bar/package.json` (`chore(release): pin vX.Y.Z`).
   The branch number is the version that ships.
7. **Fixes after promotion:** a short `fix/<slug>` PR into `release/vX.Y.Z`, then merged down into
   the next scope.
8. **Hotfixes:** `hotfix/<slug>` from `main`, PR into `main`, then merged down into the active
   `release/*` and `scope/*` the same day.
9. **Tags are made only by the release command** (`pnpm release --release-as X.Y.Z`, which is
   `commit-and-tag-version`), on the release merge commit on `main`, after the gate passed on that commit.
   A consumer app pins to that tag (ADR 0001 D4).
10. **Commit subjects are public**, because they become the changelog.
11. **A PR that changes what the bar looks like carries screenshots** from the playground at 375 and
    1440 px, folded and open, under `## Screenshots`, with the SHA they were taken on. Otherwise the
    PR says "No visible change".

## Small changes straight to scope

You may commit one small, logical change straight to the active `scope/vX.Y.Z` when it is a doc
fix, a copy fix or a one-function bug fix, and it touches nothing on the denylist. If in doubt, use
a branch and a PR.

**Denylist** (always a branch and a PR): `packages/devtools-bar/src/next/**` (the render gate),
`packages/devtools-bar/src/node/**` (the dev-server half), `packages/devtools-bar/src/protocol.js`,
`packages/devtools-bar/markers.json`, `package.json` files (except the pin), `pnpm-lock.yaml`,
`.claude/**`, `tools/**`, `.husky/**`, `.github/**`, `.versionrc.json`, `docs/process/**`, `docs/decisions/**`.

Commit on top of `origin/scope/vX.Y.Z`, one Conventional Commit, hooks on (never `--no-verify`),
and push with `git push origin HEAD:refs/heads/scope/vX.Y.Z`. Never force.

## Commits and the changelog

Conventional Commits, enforced by `.husky/commit-msg` (commitlint `config-conventional`). Scopes in
use: `bar`, `gate`, `logger`, `route-map`, `node`, `styles`, `playground`, `harness`, `release`, `docs`.
`CHANGELOG.md` is written by `pnpm release` from the commits (sections in `.versionrc.json`), and
never by hand.

## Local QA (no GitHub Actions)

Nothing runs on GitHub Actions: the repository has no workflows, and no step costs Actions
minutes. QA runs on the maintainer's machine and reports to GitHub as **commit statuses**, which
are API records on a commit, not jobs. Adapted from youdesc, whose pre-push hook is its "local CI
replacement" and whose `qa:release` / `qa:check` stamp a QA record with the commit it covers.

| Layer | What runs | When |
| --- | --- | --- |
| `.husky/pre-commit` | lint-staged (ESLint, Prettier) on staged files | every commit |
| `.husky/commit-msg` | commitlint | every commit |
| `.husky/pre-push` | `pnpm gate`, then `pnpm build:package` (the npm `dist/` and its Node import check) | every push |
| `pnpm qa` | everything a PR must pass (`tools/qa/steps.mjs`): install, gate, package build, playground build, `check:not-shipped --allow-lazy`, docs build; then posts `local-qa` and `pr-base` on HEAD | on every PR head before asking for review or a merge |
| `pnpm qa --record` | the same, and writes the result into `docs/sessions/vX.Y.Z-qa.md` | on the release head |
| `pnpm qa:check --post` | checks that the QA record still covers HEAD and posts `local-qa` and `pr-base` | after committing the record |

```bash
git push                 # pre-push: gate + package build
pnpm qa                  # full pipeline on a clean tree; the PR shows local-qa and pr-base
```

`pnpm qa` refuses a dirty tree (uncommitted files would be built), runs every step even after one
fails so one run lists every failure, and refuses to post for a commit that isn't pushed. It
exits 0 PASS, 1 FAIL, 2 refused. `pr-base` applies `tools/harness/pr-base.mjs` to every open PR
whose head is that commit, and a PR into `main` must also contain `origin/main`.

A status is for **one commit**. A push, or a merge into the PR's base, leaves the new head without
one: run `pnpm qa` again. Quote the SHA with every result.

**What a status proves, and what it doesn't.** It is posted with the maintainer's own `gh`
credentials, so it says that someone with write access ran `pnpm qa` on that commit and saw that
result. It cannot prove the run wasn't edited. The control is the same as youdesc's: only
maintainers can post statuses, and reviewers can rerun `pnpm qa` on the head.

### The QA record (release PRs)

`pnpm qa --record` writes a fenced, tool-written section into `docs/sessions/vX.Y.Z-qa.md`, with
one stamp line, `<!-- qa:meta {"commit":"<full sha>","result":"PASS|FAIL","ran":"<ISO>"} -->`, and
a row per step. A re-run replaces that section and keeps hand-written notes around it (the manual
playground checks go there). `pnpm qa:check` passes when the stamp is well formed, says PASS,
names an ancestor of HEAD, and nothing changed since except QA records and `CHANGELOG.md`
(which `pnpm release` writes on `main`). Otherwise it says "results are for <sha>; code changed
since" and names the files.

Getting the record onto the release branch keeps hard rule 3: commit it on `fix/qa-vX.Y.Z` cut
from the release head, PR it into `release/vX.Y.Z`, and Michał merges it. Its diff may change
only the QA record.

## Release checklist (on `release/vX.Y.Z`)

1. `pnpm qa --record` is PASS on the release head; the record is merged into the release branch
   through `fix/qa-vX.Y.Z`, and `pnpm qa:check --post` is green on the release → main PR.
2. Playground run by hand: `pnpm dev`, then go through every row of the home page's feature checklist
   with each of the four profiles, at 375 and 1440 px. Note the result in the QA record, outside the
   tool-written section.
3. `devbar-ship-gate` returns **PASS** for the package.
4. The scope → release PR body lists the version's changes and any contract change (ADR number).
5. Michał merges `release/vX.Y.Z` → `main`, then runs `pnpm release --release-as X.Y.Z` on `main`
   and pushes the tag (`git push --follow-tags origin main`).
6. **Publish to npm** from `main`: `pnpm release:publish` (try `--dry-run` first). It uses your own
   `npm login`, so the repository needs no `NPM_TOKEN`. It refuses unless HEAD is `main`, matches
   `origin/main`, carries the tag `vX.Y.Z` of the package's version, and `pnpm qa:check` covers it.
   Packages published from a laptop carry no npm provenance (that needs a CI identity), so
   `publishConfig.provenance` is `false`.
7. **Deploy the docs** from `main`: `pnpm docs:deploy`. It builds the site with the
   `/devtools-bar` base path and pushes it as one fast-forward commit to `gh-pages`, which Pages
   serves (Settings → Pages → Source: Deploy from a branch, `gh-pages`, `/ (root)`).
8. Open the next `scope/vX.Y+1.0` and `release/vX.Y+1.0` from `main`, then pin.

## Picking a version up in a consumer app

The app adds `@interdisciplinary/devtools-bar` at the tag
(`github:interdisciplinary-xyz/devtools-bar#vX.Y.Z&path:/packages/devtools-bar`, per ADR 0001 D4).
It does this on a feature branch of **its own** current `scope/vX.Y.Z`, following its own copy of
this flow.
