---
name: devbar-ship-check
description: >-
  Verification checklist proving the devtools bar can't reach a real user: per-environment gate
  matrix, header-forging tests, production bundle scan, /__dev endpoint exposure, bundle cost.
  Use before merging a package release or an app integration, or when asked "is the dev bar
  safe to ship?" / "could users see the dev bar?".
---

# Ship check

## 1. Gate matrix (each cell must match)

| environment | expected | how to verify |
| --- | --- | --- |
| `next dev`, browser on the same machine | **shown** | run the app's dev server, open localhost |
| `next dev`, another device on the LAN (Portless `--lan`) | hidden | request with a LAN IP Host. The node half must not set the local-client header |
| `next dev`, client sends `x-dev-local-client: 1` from the LAN | hidden | the header is stripped before marking, and only the per-process token counts |
| plain `next dev -H 0.0.0.0` (no node half), LAN client sends the header | hidden | no `DEVTOOLS_BAR_LOCAL_TOKEN` in the env → `header` mode shows nothing |
| local `next start`, localhost | `dev-only` hidden / `dev-or-local-host` shown | depends on the app's gate mode (ADR 0001 D3) |
| local `next start`, `Host: evil.com` + `X-Forwarded-Host: localhost` | hidden | XFH must never be trusted |
| Vercel preview or production | **hidden** | open the deployment; there's no `[data-devtools-bar]` in the DOM |
| test runner (`isTest` / Playwright) | as the app's e2e expects | the app's dev-bar e2e |
| cookie `devtools_bar=off` | hidden | set the cookie, reload |

Unit-test the gate function with these inputs as a table. Prove the browser cells once per integration.

## 2. Production bundle

```bash
pnpm -C <repo> build            # the user or integrator runs this; read-only agents don't
node tools/check-not-shipped.mjs --app <app>
```

- `dev-only` apps: must exit 0.
- `dev-or-local-host` apps: hits are allowed **only** in lazy chunks. Check that no entry or layout chunk
  contains a marker: `grep -l` the hit files in `.next/app-build-manifest.json` / `build-manifest.json` root entries.
- The script refuses a dev `.next` (no `BUILD_ID`) on purpose.

## 3. Dev endpoints

`/__dev/*` responds only when the local-client mark is present and `NODE_ENV==='development'`.
In a production build those routes return 404, with nothing about a request log or the route list.

## 4. Cost

The first-load JS of a production route is unchanged against `main`, within ±1 kB. Compare the
`next build` route tables.

## Report format

PASS / FAIL / BLOCKED per app. For each FAIL, give the scenario (who, which URL, what they see) and `file:line`.
