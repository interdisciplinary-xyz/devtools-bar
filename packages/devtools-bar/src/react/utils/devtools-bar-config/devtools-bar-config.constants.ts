import type { DevStorageKeys } from '../../../protocol.js';

/** What the toolbar's non-React helpers need from the host app. */
export type DevtoolsBarRuntimeConfig = {
  /** Namespaced browser storage keys (see `createDevStorageKeys`). */
  storageKeys: DevStorageKeys;
  /** Every locale that appears as a URL prefix (all but the default one). */
  localePrefixes: readonly string[];
  /**
   * The app runs the node half (a custom `server.js`), so `/__dev/*` is
   * served. Without it the route map reads `/sitemap.xml` itself.
   */
  nodeHalf: boolean;
};

export type ConfigureDevtoolsBarOptions = {
  storagePrefix: string;
  locales: readonly string[];
  defaultLocale: string;
  nodeHalf?: boolean;
};
