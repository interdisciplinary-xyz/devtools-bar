import { describe, expect, it } from 'vitest';

import * as protocol from './protocol.js';

/** protocol.d.ts must describe exactly what protocol.js exports. */
describe('protocol.d.ts', () => {
  it('declares every runtime export', () => {
    expect(Object.keys(protocol).sort()).toEqual(
      [
        'DEFAULT_DEV_STORAGE_PREFIX',
        'DEVTOOLS_BAR_OPT_OUT_COOKIE',
        'DEVTOOLS_BAR_OPT_OUT_VALUE',
        'DEV_LOCAL_CLIENT_HEADER',
        'DEV_PATH_PREFIX',
        'DEV_REQUEST_LOG_PATH',
        'DEV_ROUTES_PATH',
        'createDevStorageKeys',
      ].sort()
    );
  });
  it('literal values match their declared types', () => {
    const literals: Record<string, string> = {
      DEV_LOCAL_CLIENT_HEADER: protocol.DEV_LOCAL_CLIENT_HEADER,
      DEV_PATH_PREFIX: protocol.DEV_PATH_PREFIX,
      DEV_REQUEST_LOG_PATH: protocol.DEV_REQUEST_LOG_PATH,
      DEV_ROUTES_PATH: protocol.DEV_ROUTES_PATH,
      DEFAULT_DEV_STORAGE_PREFIX: protocol.DEFAULT_DEV_STORAGE_PREFIX,
      DEVTOOLS_BAR_OPT_OUT_COOKIE: protocol.DEVTOOLS_BAR_OPT_OUT_COOKIE,
      DEVTOOLS_BAR_OPT_OUT_VALUE: protocol.DEVTOOLS_BAR_OPT_OUT_VALUE,
    };
    expect(literals).toEqual({
      DEV_LOCAL_CLIENT_HEADER: 'x-dev-local-client',
      DEV_PATH_PREFIX: '/__dev/',
      DEV_REQUEST_LOG_PATH: '/__dev/request-log',
      DEV_ROUTES_PATH: '/__dev/routes',
      DEFAULT_DEV_STORAGE_PREFIX: 'dev_',
      DEVTOOLS_BAR_OPT_OUT_COOKIE: 'devtools_bar',
      DEVTOOLS_BAR_OPT_OUT_VALUE: 'off',
    });
  });
});
