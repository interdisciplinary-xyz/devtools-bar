# Floating launcher: design

Status: approved 2026-12-29. Replaces the full-width bottom bar of v0.1.0 before its first release.

## Why

The two-row bar spans the whole bottom edge, needs a spacer that pushes every page up, and makes
each app tune z-index, row heights and `--dev-bar-height`. A floating icon that opens a panel, in
the spirit of the Next.js dev-tools indicator, costs no layout at all.

## Decisions

| Question                   | Decision                                                                         |
| -------------------------- | -------------------------------------------------------------------------------- |
| What a click opens         | A popover panel anchored to the icon                                             |
| Where the icon lives       | Draggable, snaps to a corner, remembered per app; default bottom-right           |
| What the closed icon shows | The icon, plus a red count of failed requests when there are any                 |
| How the panel is organised | A menu with drill-in pages (Links, Switches, API requests)                       |
| Bar variant                | Removed: one shape only                                                          |
| Implementation             | Plain React and the package's scoped CSS (no shadow DOM, no `popover` attribute) |

Shadow DOM was rejected because host slots (youdesc's status readout, each app's language switcher)
and host CSS custom properties would have to cross the shadow boundary. The `popover` attribute was
rejected for now because the top layer would also cover Payload's admin dialogs; it can be added
to the panel later.

## Shape and behaviour

- **Icon**: a 36 px round button with the bar's mark, 16 px from its corner. Dragging it snaps it
  to the nearest corner, saved per app; default bottom-right, opposite Next's badge.
- **Badge**: a red pill beside the icon with the number of browser requests in this tab that
  returned 4xx/5xx or failed. Opening the API page clears it.
- **Panel**: about 320 px wide, opening toward the middle of the screen. Closes on outside click,
  Esc, or a second click on the icon.
- **Menu page**: a header (app and brand, locale, close), readouts (viewport and breakpoint, path,
  user), the host slots, then rows for Links, Switches and API requests (with the failed count).
  Each row opens its page, which has a back arrow.
- **API page**: the panel widens to about 560 × 420 px and shows today's request logger (live
  requests, filters, route map).
- **Removed**: the spacer, row heights, `--dev-bar-height`, `data-rows` and the fold state. The
  page never moves.

## Components and data flow

Entry points (`./react`, `./react/lazy`, `./next`, `./node`, `./protocol`) and the `DevtoolsBar`
name and props stay, so the app adapters change little. The gate, lazy loading, request log and
route map are unchanged.

New, each a folder under `src/react/components/` with tests:

- `devtools-launcher`: the icon, the badge, drag and snap; corner stored as `<prefix>devtools-corner`.
- `devtools-panel`: the card, outside click and Esc, focus handling, placement away from the corner.
- `panel-menu`, `panel-links`, `panel-switches`, `panel-api`: the pages, switched by local `page`
  state (no router). `panel-api` wraps the existing `RequestLogger`; the readouts move into
  `panel-menu`.

Props:

- Removed: `spacer`, `insetStart`, `legacyFoldKeys` (and the fold storage and its migration).
- Added: `defaultCorner` (default `'bottom-right'`); `features.launcherOffset` for extra distance
  from the corner; `features.serverRequestLog` (default on) so apps without a custom `server.js`
  never ask for `/__dev/request-log`.
- Kept: `zIndex`, now applied to the icon and the panel.

`markers.json` replaces `.dtb-row`, `.dtb-actions` and `.dtb-spacer` with `.dtb-launcher` and
`.dtb-panel`; `tools/check-not-shipped.mjs` and empatalk's copy read the file.

## Per app

- **youdesc**: drop `insetStart`, `spacer`, the `admin` padding in `custom.scss`, the spinner's
  `--dev-bar-height` calc and the e2e checks that read it (`app-tabs-persist`, `suggestions`).
  Status and language slots move into the menu. `serverRequestLog: false`.
- **respect.click**: drop the `--z-sticky` band spec and the slot spacer; Next's badge stays
  bottom-left. `serverRequestLog: false`.
- **empatalk**: drop any layout built around the bar's height; its server log keeps working.
- **All**: take the new tarball (`vendor/`), until devtools-bar is tagged.

## Accessibility, small screens, edge cases

- The icon is a `<button>` with `aria-expanded`, `aria-controls` and the label "Developer tools"
  ("Developer tools, 3 failed requests" when there are failures); the badge is `aria-hidden`.
- The panel is a non-modal `role="dialog"` with `aria-label`. Focus moves to its first item on open
  and back to the icon on close. Esc on a drill-in page goes back; on the menu it closes.
- Dragging uses a 4 px threshold so a click is never a drag. Alt + arrow keys on the icon move it
  between corners.
- `prefers-reduced-motion`: no page slide, no snap animation.
- Below 480 px wide the panel is a bottom sheet up to 70 % of the viewport height; the API page
  scrolls inside it.
- The icon never takes focus or shortcuts while a text field is focused.
- The CSS stays scoped as now; the lazy chunk should not grow past today's.

## Testing

- Package: unit tests for corner snapping, corner storage, the failed count and page navigation
  including Esc; happy-dom component tests for open, close, focus, outside click and slots in the
  menu. Gate, request-log and route-map tests stay. `pnpm gate` passes.
- Playground: all four corners, the mobile sheet and the API page checked by hand;
  `check-not-shipped --allow-lazy` passes on a production build with the new markers.
- Apps: adapter tests updated, bar-height and spacer tests removed; typecheck, unit tests and each
  repo's own checks pass; new tarball pushed and Vercel green.
