# Floating launcher: implementation plan

Design: `docs/plans/2026-12-29-floating-launcher-design.md`. Decision: ADR 0002.
Branch: `feat/unified-package` (PR #1 → `scope/v0.1.0`), one commit per step.

## 1. Package: launcher and panel shell

1. `src/react/utils/launcher-corner/`: `Corner` type, `nearestCorner(point, viewport)`,
   `readCorner` / `writeCorner` (`<prefix>devtools-corner`, falls back to `defaultCorner`), with
   unit tests.
2. `src/react/utils/request-log/`: `getFailedCount()`, `markFailuresSeen()` and a subscribe that
   ignores entries seen before the mark; tests.
3. `src/react/components/devtools-launcher/`: the 36 px `<button>` (`aria-expanded`,
   `aria-controls`, label with the failed count), the `aria-hidden` badge, pointer drag with a
   4 px threshold and snap, Alt + arrow keys to change corner, `features.launcherOffset`.
   Component tests: click toggles, drag under threshold is a click, drag snaps and saves.
4. `src/react/components/devtools-panel/`: non-modal `role="dialog"`, placement away from the
   corner, outside click and Esc, focus in on open and back on close, bottom sheet below 480 px,
   `prefers-reduced-motion`. Component tests: open, close paths, focus.

## 2. Package: pages

5. `panel-menu`: header (app, brand, locale, close), readouts (viewport and breakpoint, path, user,
   each behind its `features` flag), slots (`status`, `locale`, `end`), rows for Links, Switches and
   API requests (with the failed count). Rows hide when empty.
6. `panel-links` (with `devOnly` handling as today), `panel-switches` (reuses
   `devtools-bar-switch`), `panel-api` (wraps `RequestLogger`, widens the panel to 560 × 420,
   calls `markFailuresSeen`).
7. Page state and Esc-goes-back in `devtools-panel`; tests for navigation.

## 3. Package: swap and clean up

8. `DevtoolsBar` renders launcher + panel instead of the rows. Remove `spacer`, `insetStart`,
   `legacyFoldKeys`, `utils/fold-state`, `utils/slots-layout` and the "More developer tools" tray,
   `data-rows`, the row-height variables and their CSS. Add `defaultCorner`,
   `features.launcherOffset`, `features.serverRequestLog` (start the server poll from the bar
   instead of at module load, only when on).
9. Rewrite `styles.css` for `.dtb-launcher`, `.dtb-panel` and the pages; keep the scoped reset.
10. `markers.json` and `tools/check-not-shipped.mjs` CSS markers per ADR 0002 D3; update
    `devbar-contract`, `devbar-ship-check` skills, `README.md` and the `devbar-engineer` agent
    (also add `react-dom` to its peer list).
11. `pnpm gate` passes.

## 4. Playground

12. Update `apps/playground/src/devtools/*` (drop spacer and inset; `drop-up-locale-switcher`
    becomes an ordinary slot). Check all four corners, drag, Esc, the mobile sheet and the API page
    under `pnpm dev`.
13. `pnpm build`, then `node tools/check-not-shipped.mjs --dir apps/playground/.next --allow-lazy`
    exits 0. Compare the lazy chunk size with today's.
14. Push `feat/unified-package`.

## 5. Apps (one at a time, each on its `feat/devtools-bar`)

The three main checkouts now hold `feat/devtools-bar` and may carry the owner's own uncommitted
work: stage only devtools-bar files, never stash.

For each app: `pnpm pack` the package into `vendor/interdisciplinary-devtools-bar-0.1.0-<sha>.tgz`,
remove the old tarball, `pnpm add` it, keep the lockfile diff to the package's entries.

15. **respect.click**: `devtools-bar-with-app.tsx` drops `spacer` / `insetStart`; remove the
    `--z-sticky` band and spacer cases from `devtools-bar-slot.spec.tsx`;
    `features.serverRequestLog: false`. `test:types`, `test:unit`, `knip:gate`, lint.
16. **youdesc**: `youdesc-devtools-bar.tsx` drops `insetStart`, `spacer`, `legacyFoldKeys`;
    remove `DEVTOOLS_BAR_SITE_INSET` and related constants in `domains/ui/constants.ts` (and its
    test), the `--dev-bar-height` uses in `globals.css`, the `app-page-tabs` spinner calc, the
    `/admin` padding in `custom.scss`, and the bar-height checks in `e2e/setup/app-tabs-persist`
    and `e2e/brand/suggestions`; `features.serverRequestLog: false`. Update
    `devtools-bar-mount.test.ts`. Typecheck, unit tests, `standard`; push with the dummy
    `MONGODB_URI`.
17. **empatalk**: adapter drops layout props; update the CSS markers in
    `scripts/tools/check-dev-toolbar-not-shipped.mjs` if it keeps its own list; `.gitignore`
    exception stays. tsc, adapter tests, `audit:packages`.
18. Push each, wait for Vercel to go green, update each PR description's "What" section.

## Done when

- `pnpm gate` and the playground leak check pass.
- All three app PRs are green on Vercel, with their own checks passing locally.
- The owner has looked at the launcher in at least one app.
