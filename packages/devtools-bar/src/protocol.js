/**
 * The devtools-bar protocol: the literals the browser half (`./react`), the
 * render gate (`./next`) and the plain-Node server half (`./node`) must
 * agree on. ONE definition each — before the package existed they were
 * duplicated across the app and kept "in sync" by comments.
 *
 * Plain ESM JavaScript with JSDoc types, not TypeScript: `server.js` imports
 * the Node half (and through it this file) with plain `node`, outside the
 * Next build, so there is no TS loader at runtime.
 *
 * `tools/check-not-shipped.mjs` scans a production client bundle for the
 * string literals listed in the package's `markers.json`. That file is the
 * source: when a literal here changes, update `markers.json` with it.
 */

/**
 * Set by the dev server (`./node/local-client.js`) on requests that come from
 * this machine — never on requests from other LAN devices reaching the
 * Portless `--lan` host. Any client-sent copy is stripped first. Its value is
 * the per-process token in `process.env[DEV_LOCAL_CLIENT_TOKEN_ENV]`, so a
 * client can't forge it even where the node half isn't in front (plain
 * `next dev -H 0.0.0.0`). Read by `shouldRenderDevtoolsBar()` (`./next`).
 */
export const DEV_LOCAL_CLIENT_HEADER = 'x-dev-local-client';

/**
 * The `process.env` key holding the random token the node half generates when
 * it loads. Next's server runs in the custom server's process, so the gate
 * reads the same value. Not set → the gate treats no request as local.
 */
export const DEV_LOCAL_CLIENT_TOKEN_ENV = 'DEVTOOLS_BAR_LOCAL_TOKEN';

/** Every dev-server endpoint lives under this prefix (local clients only). */
export const DEV_PATH_PREFIX = '/__dev/';

/** Server-side request log, polled by the toolbar's request logger. */
export const DEV_REQUEST_LOG_PATH = '/__dev/request-log';

/** Route inventory (sitemap paths + `page.tsx` patterns) for the route map. */
export const DEV_ROUTES_PATH = '/__dev/routes';

/** Storage prefix used when the host app doesn't pass `storagePrefix`. */
export const DEFAULT_DEV_STORAGE_PREFIX = 'dev_';

/**
 * @typedef {{
 *   local: {
 *     TOOLBAR_COLLAPSED: string;
 *     TOOLBAR_LOGGER: string;
 *     ROUTE_MAP: string;
 *   };
 *   session: {
 *     ROUTE_MAP_PENDING_NAV: string;
 *     ROUTE_AUTOPLAY: string;
 *   };
 * }} DevStorageKeys
 */

/**
 * Browser storage keys of the dev tooling, namespaced by the host app's
 * prefix (e.g. `myapp_` → `myapp_dev_toolbar_collapsed`; the first host
 * passes the prefix its keys had before the package existed, so they are
 * unchanged). They only ever exist on a developer's machine.
 *
 * @param {string} prefix
 * @returns {DevStorageKeys}
 */
export function createDevStorageKeys(prefix) {
  return {
    local: {
      /** Toolbar collapsed to the corner pill. */
      TOOLBAR_COLLAPSED: `${prefix}dev_toolbar_collapsed`,
      /** API logger: active view + list open. */
      TOOLBAR_LOGGER: `${prefix}dev_toolbar_logger`,
      /** The persisted "routes visited × requests made" test run. */
      ROUTE_MAP: `${prefix}dev_route_map`,
    },
    session: {
      /**
       * The route a route-map link was clicked for, so the landing page can
       * tell a redirect (e.g. to a slug-translated URL) from a plain visit.
       * Consumed on the next page load.
       */
      ROUTE_MAP_PENDING_NAV: `${prefix}dev_route_map_pending_nav`,
      /** Route-map autoplay: running flag + routes already tried this run. */
      ROUTE_AUTOPLAY: `${prefix}dev_route_autoplay`,
    },
  };
}

/**
 * Opt-out cookie: `devtools_bar=off` hides the bar on this browser (used by
 * screenshot scripts and e2e). Hosts can add legacy names (respect.click's
 * Playwright setup sets `dev-bar=off`).
 */
export const DEVTOOLS_BAR_OPT_OUT_COOKIE = 'devtools_bar';
export const DEVTOOLS_BAR_OPT_OUT_VALUE = 'off';
