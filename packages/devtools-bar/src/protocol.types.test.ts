import { describe, expect, expectTypeOf, it } from 'vitest';

import * as protocol from './protocol.js';

/**
 * protocol.d.ts must describe exactly what protocol.js exports. `pnpm
 * typecheck` covers this file (tsconfig includes `src`), so the
 * `expectTypeOf` lines fail the typecheck when a declared literal drifts;
 * the `expect` lines fail the test when the runtime value does.
 */
describe('protocol.d.ts', () => {
  it('declares every runtime export', () => {
    expect(Object.keys(protocol).sort()).toEqual(
      [
        'DEFAULT_DEV_STORAGE_PREFIX',
        'DEVTOOLS_BAR_OPT_OUT_COOKIE',
        'DEVTOOLS_BAR_OPT_OUT_VALUE',
        'DEV_LOCAL_CLIENT_HEADER',
        'DEV_LOCAL_CLIENT_TOKEN_ENV',
        'DEV_PATH_PREFIX',
        'DEV_REQUEST_LOG_PATH',
        'DEV_ROUTES_PATH',
        'createDevStorageKeys',
      ].sort()
    );
  });

  it('each literal has its exact declared type and value', () => {
    expectTypeOf(
      protocol.DEV_LOCAL_CLIENT_HEADER
    ).toEqualTypeOf<'x-dev-local-client'>();
    expect(protocol.DEV_LOCAL_CLIENT_HEADER).toBe('x-dev-local-client');

    expectTypeOf(
      protocol.DEV_LOCAL_CLIENT_TOKEN_ENV
    ).toEqualTypeOf<'DEVTOOLS_BAR_LOCAL_TOKEN'>();
    expect(protocol.DEV_LOCAL_CLIENT_TOKEN_ENV).toBe(
      'DEVTOOLS_BAR_LOCAL_TOKEN'
    );

    expectTypeOf(protocol.DEV_PATH_PREFIX).toEqualTypeOf<'/__dev/'>();
    expect(protocol.DEV_PATH_PREFIX).toBe('/__dev/');

    expectTypeOf(
      protocol.DEV_REQUEST_LOG_PATH
    ).toEqualTypeOf<'/__dev/request-log'>();
    expect(protocol.DEV_REQUEST_LOG_PATH).toBe('/__dev/request-log');

    expectTypeOf(protocol.DEV_ROUTES_PATH).toEqualTypeOf<'/__dev/routes'>();
    expect(protocol.DEV_ROUTES_PATH).toBe('/__dev/routes');

    expectTypeOf(protocol.DEFAULT_DEV_STORAGE_PREFIX).toEqualTypeOf<'dev_'>();
    expect(protocol.DEFAULT_DEV_STORAGE_PREFIX).toBe('dev_');

    expectTypeOf(
      protocol.DEVTOOLS_BAR_OPT_OUT_COOKIE
    ).toEqualTypeOf<'devtools_bar'>();
    expect(protocol.DEVTOOLS_BAR_OPT_OUT_COOKIE).toBe('devtools_bar');

    expectTypeOf(protocol.DEVTOOLS_BAR_OPT_OUT_VALUE).toEqualTypeOf<'off'>();
    expect(protocol.DEVTOOLS_BAR_OPT_OUT_VALUE).toBe('off');
  });

  it('createDevStorageKeys has its declared shape', () => {
    expectTypeOf(protocol.createDevStorageKeys).toEqualTypeOf<
      (prefix: string) => protocol.DevStorageKeys
    >();
    expect(protocol.createDevStorageKeys('x_').local.LAUNCHER_CORNER).toBe(
      'x_dev_toolbar_corner'
    );
  });
});
