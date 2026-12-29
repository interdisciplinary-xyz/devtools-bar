import {
  createDevStorageKeys,
  DEFAULT_DEV_STORAGE_PREFIX,
} from '../../../protocol.js';
import type {
  ConfigureDevtoolsBarOptions,
  DevtoolsBarRuntimeConfig,
} from './devtools-bar-config.constants';

let config: DevtoolsBarRuntimeConfig = {
  storageKeys: createDevStorageKeys(DEFAULT_DEV_STORAGE_PREFIX),
  localePrefixes: [],
  nodeHalf: true,
};

/**
 * Inject the host app's values (plan R8) into the toolbar's module-level
 * helpers — the storage readers/writers and the route-inventory loader run
 * outside React, so a context can't reach them. `DevtoolsBar` calls this at
 * the top of every render, before any of its hooks or children read it.
 * Idempotent: the same props always produce the same config.
 *
 * Single-instance: the config is module-level state, so if more than one
 * `DevtoolsBar` were mounted the last one to render would win. The toolbar is
 * mounted once per app root; don't mount two with different props.
 */
export function configureDevtoolsBar({
  storagePrefix,
  locales,
  defaultLocale,
  nodeHalf = true,
}: ConfigureDevtoolsBarOptions): void {
  config = {
    storageKeys: createDevStorageKeys(storagePrefix),
    localePrefixes: locales.filter((locale) => locale !== defaultLocale),
    nodeHalf,
  };
}

export const getDevtoolsBarConfig = (): DevtoolsBarRuntimeConfig => config;
