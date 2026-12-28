---
name: devbar-inventory
description: >-
  Refresh and read the inventory of the dev bars currently in youdesc, respect.click and
  empatalk: features, gating, links, storage keys, test ids, icons, mount points. Use at the
  start of the project, before an ADR, before integrating an app, or when someone asks "what
  does app X's bar do today?" / "what's different between the bars?".
---

# Dev bar inventory

## Run

```bash
node tools/inventory.mjs                 # markdown matrix of all three apps
node tools/inventory.mjs --app youdesc   # one app
node tools/inventory.mjs --json          # for scripts or agents
node tools/inventory.mjs > docs/inventory.md   # refresh the committed baseline
```

It reads `tools/apps.json`. If an app moves its bar, update `currentImpl` / `mountPoints` there first.

## Reading it honestly

The tool uses regex probes over code with comments stripped. It's a map, not proof.
- A ✓ means "the code looks like it does this". Before you rely on a row, confirm it in the file.
- A · can hide a feature that lives outside `currentImpl`, such as a layout or a provider. Check the
  app's mount points.
- Known blind spots: behaviour inside imported hooks in another folder, CSS-only behaviour (the
  clearance spacer), and anything decided in `next.config` or a custom `server.js` (empatalk's node half).

## After refreshing

Diff it against the committed `docs/inventory.md`. Any new row, or a ✓ that turned into ·, in an app
means someone changed that app's bar since the baseline. Tell `devbar-architect` before integrating
that app.
