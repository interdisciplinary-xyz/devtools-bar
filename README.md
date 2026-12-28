# devtools-bar

One developer bar for **youdesc**, **respect.click** and **empatalk**, replacing three copies that
had drifted apart. It's never rendered to a real user.

**Status:** v0.1.0 on `scope/v0.1.0`. The package and a playground app carry every feature of the
three bars. No app uses it yet. Open decisions: ADR 0001 D3 (accept the per-app gate) and D4
(distribution).

```bash
pnpm install
pnpm dev        # http://localhost:3100: the playground, with the bar's node half
pnpm gate       # typecheck, unit tests, branch-flow rule tests
```

The playground's home page lists every feature with how to try it. The **Profile** switch in the bar
swaps between youdesc's, respect.click's and empatalk's configuration.

- Package: `packages/devtools-bar` (`@interdisciplinary/devtools-bar`), with its contract in `.claude/skills/devbar-contract`
- Branches and releases: `docs/process/release-manager.md` (feat → scope → release → main)
- What each app's old bar did: `docs/inventory.md`
- Rules for agents: `CLAUDE.md`. Start with `/devbar-workflow`.
