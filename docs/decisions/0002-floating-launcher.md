# 0002: A floating launcher instead of the bottom bar

Status: **accepted** (owner, 2026-12-29)
Date: 2026-12-29
Design: `docs/plans/2026-12-29-floating-launcher-design.md`
Supersedes: parts of 0001 D1 (the bar's layout and fold toggle) and D5 (fold-key migration)

## Context

v0.1.0 renders a full-width, two-row bar along the bottom edge. It needs a spacer that pushes every
page up, a fold state with legacy-key migration, and per-app tuning: youdesc's `insetStart` and
`/admin` padding, its spinner's `--dev-bar-height` calc, respect.click's `--z-sticky` band.
After seeing it running in youdesc, the owner asked for the shape of the Next.js dev-tools
indicator: one floating icon that expands on click. v0.1.0 is not released, so no consumer depends
on the bar's layout yet.

## Decisions

### D1. One shape: a floating launcher and a popover panel

The bar becomes a 36 px icon that snaps to a corner (draggable, remembered per app, default
bottom-right, opposite Next's badge) and opens a non-modal panel with a menu and drill-in pages:
Links, Switches, API requests. There is no bar variant.

### D2. Plain React and the package's scoped CSS

No shadow DOM: host slots and host CSS custom properties must keep reaching the bar. No `popover`
attribute for now: the top layer would also cover Payload's admin dialogs.

### D3. Contract changes

- Removed props: `spacer`, `insetStart`, `legacyFoldKeys`. Removed: fold storage and its
  migration, the `data-rows` hook, `--dtb-row-height`, `--dtb-logger-height`, `--dev-bar-height`.
- Added props: `defaultCorner` (`'bottom-right'` by default); `features.launcherOffset`;
  `features.serverRequestLog` (default on; off skips `/__dev/request-log` in apps without a custom
  `server.js`).
- Kept: entry points, the `DevtoolsBar` name, the server gate, lazy loading, `zIndex` (now on the
  icon and the panel), slots, request log and route map.
- New storage key: `<prefix>devtools-corner`. Old fold keys are left alone, not migrated.
- Leak markers: the `.dtb-row`, `.dtb-actions` and `.dtb-spacer` CSS markers in
  `tools/check-not-shipped.mjs` become `.dtb-launcher` and `.dtb-panel`; the strings
  `Fold developer tools` and `More developer tools` in `markers.json` become `Developer tools`
  and the panel's root attribute.

## Consequences

- Each app's adapter loses its layout code and the tests built around the bar's height.
- respect.click's opt-out cookie (0001 D5) still hides the launcher.
- The ship gate's CSS scan has new class names; empatalk's copy of the check reads `markers.json`
  and its own CSS list, which has to follow.

## Addendum (2026-12-29): the API page's tabs

The API page's tabs are **Route map**, first and the default, and **Suggestions**: what the
recorded requests suggest improving (failing requests, N+1 series, waterfalls, duplicates, heavy and
slow responses), each with the route, the requests and a fix. The **Live requests** tab is removed:
each route map row already expands to show that route's requests, and the launcher's badge still
counts failed ones. The route map stores, per route, the longest waterfall seen (`longestChain`,
optional, so stored runs still parse). GraphQL rules wait for ADR 0003 D3.

