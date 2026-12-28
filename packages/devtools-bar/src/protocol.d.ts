/**
 * Types for `protocol.js`. That file stays plain ESM JavaScript so the node
 * half (`./node`) loads under plain `node`, outside any TS build. Once the
 * package sits in a consumer's node_modules, TypeScript won't infer types from
 * a relative `.js` import there (TS7016), so it needs these declarations.
 * Keep them in step with protocol.js; `protocol.types.test.ts` checks that they
 * match (not `*.d.test.ts`: TypeScript reads `.d.*.ts` as a declaration file
 * and, with `skipLibCheck`, never checks it).
 */
export declare const DEV_LOCAL_CLIENT_HEADER: 'x-dev-local-client';
export declare const DEV_LOCAL_CLIENT_TOKEN_ENV: 'DEVTOOLS_BAR_LOCAL_TOKEN';
export declare const DEV_PATH_PREFIX: '/__dev/';
export declare const DEV_REQUEST_LOG_PATH: '/__dev/request-log';
export declare const DEV_ROUTES_PATH: '/__dev/routes';
export declare const DEFAULT_DEV_STORAGE_PREFIX: 'dev_';
export declare const DEVTOOLS_BAR_OPT_OUT_COOKIE: 'devtools_bar';
export declare const DEVTOOLS_BAR_OPT_OUT_VALUE: 'off';

export type DevStorageKeys = {
  local: {
    TOOLBAR_COLLAPSED: string;
    TOOLBAR_LOGGER: string;
    ROUTE_MAP: string;
  };
  session: {
    ROUTE_MAP_PENDING_NAV: string;
    ROUTE_AUTOPLAY: string;
  };
};

export declare function createDevStorageKeys(prefix: string): DevStorageKeys;
