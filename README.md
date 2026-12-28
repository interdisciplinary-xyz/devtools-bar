# devtools-bar

One developer bar for **youdesc**, **respect.click** and **empatalk**, replacing the three copies that
have drifted apart.

**Status:** setup. Nothing is built yet: agents, skills and tools are in place, and the foundations ADR
is waiting on two decisions (`docs/decisions/0001-foundations.md`, D3 gate policy and D4 distribution).

- Start: open Claude Code here and run `/devbar-workflow`.
- What each app's bar does today: `docs/inventory.md` (regenerate with `node tools/inventory.mjs`).
- Proving the bar isn't in a production bundle: `node tools/check-not-shipped.mjs --app <app>`.
- Rules for agents: `CLAUDE.md`.
