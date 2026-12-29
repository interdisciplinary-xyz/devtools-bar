---
name: devbar-workflow
description: >-
  Entry point and router for building the unified devtools bar across youdesc, respect.click and
  empatalk. Use when the user says "devtools bar", "dev bar", "dev toolbar", "unify the bar",
  "next step", "where are we", or asks to build, port, integrate or ship the shared bar. Decides
  which phase is current and which agent or skill runs next.
---

# devtools-bar workflow

## Phases (in order, and none skipped)

| # | phase | who | done when |
| - | --- | --- | --- |
| 0 | Inventory | `devbar-inventory` skill (maintainers only; contributors skip this phase) | `node tools/inventory.mjs` run today and reviewed by hand |
| 1 | Contract | `devbar-architect` agent | ADR accepted by the owner (status line says **accepted**), and the `devbar-contract` skill updated |
| 2 | Package | `devbar-engineer` agent | `packages/devtools-bar` typechecks, tests pass, and every contract item is marked implemented |
| 3 | Integrate (per app) | `devbar-integrator` agent (maintainers only), with the app name | branch `feat/devtools-bar` off the app's current scope, the app's checks green, the old bar deleted |
| 4 | Parity (per app) | `devbar-parity-auditor` agent (maintainers only) | no **lost** items, or each one dropped by an ADR |
| 5 | Ship gate (per app) | `devbar-ship-gate` agent | **PASS** |
| 6 | PR | `release-manager` agent, then the user | in this repo: feat → `scope/vX.Y.Z` → `release/vX.Y.Z` → `main` → tag (`docs/process/release-manager.md`). In an app: `feat/devtools-bar` → that app's scope |

App order: **respect.click → youdesc → empatalk** (ADR 0001, Consequences).

The inventory, integrator and parity-auditor tooling names repos on the maintainer's machine, so it
is gitignored and lives only in local clones (with `tools/apps.local.json`, under `.claude/agents/local-*` and `.claude/skills/local-*`).

## Where are we?

Answer from the evidence, not from memory:
- `ls docs/decisions` and the `Status:` lines in those files
- whether `packages/devtools-bar/package.json` exists, and `pnpm -C packages/devtools-bar test`
- for each app: `git -C ~/<path> branch --list 'feat/devtools-bar*'` and `git -C ~/<path> log --oneline -5 <branch>`

## Hand-offs

Agents only see their prompt. Always pass the app name, the branch, the ADR numbers in force, and the
previous phase's report (for example, the parity auditor's **lost** list goes to the integrator).

## Parallelism

Phases 3–5 for *different* apps can run in parallel once phase 2 is done. Phases 4 and 5 for the same
app can also run in parallel, since both are read-only. Never run two integrators on the same app.
