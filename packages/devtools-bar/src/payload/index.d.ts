import type { DevtoolsBarGateOptions } from '../next/gate';
import type {
  DevtoolsBarFeatures,
  DevtoolsBarLink,
  DevtoolsBarProps,
} from '../react/components/devtools-bar/devtools-bar.constants';

/** The parts of a Payload config this entry point reads. Any Payload 3 config fits. */
export type PayloadConfigLike = {
  routes?: {
    admin?: string;
    api?: string;
    graphQL?: string;
    graphQLPlayground?: string;
  };
  graphQL?: { disable?: boolean; disablePlaygroundInProduction?: boolean };
  admin?: {
    components?: { header?: unknown[]; [key: string]: unknown };
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

/** Props of the bar in `/admin`. Serializable: Payload passes them to a server component. */
export type DevtoolsBarAdminOptions = {
  appId?: string;
  /** Added after the Payload links (Admin, GraphQL). */
  links?: DevtoolsBarLink[];
  /** Replace the Payload links instead of adding to them. */
  replaceLinks?: boolean;
  storagePrefix?: string;
  features?: DevtoolsBarFeatures;
  /** The server gate's options; its `extraLocalHostnames` reach the bar too. */
  gate?: DevtoolsBarGateOptions;
  zIndex?: number;
  defaultCorner?: DevtoolsBarProps['defaultCorner'];
};

export type DevtoolsBarPluginOptions = DevtoolsBarAdminOptions & {
  /** `false` adds nothing. Default `true`. */
  enabled?: boolean;
  /**
   * Mount the app's own component instead of `DevtoolsBarAdmin`: a Payload
   * component path (`'/src/devtools/admin-bar#AdminBar'`) or `{ path, serverProps }`.
   */
  component?:
    | string
    | {
        path: string;
        exportName?: string;
        serverProps?: object;
        clientProps?: object;
      };
};

export declare const DEVTOOLS_BAR_ADMIN_COMPONENT: string;
export declare function payloadDevtoolsLinks(
  config: PayloadConfigLike
): DevtoolsBarLink[];
export declare function payloadDevtoolsGraphql(
  config: PayloadConfigLike
): { endpoints: string[] } | undefined;
export declare function devtoolsBarPlugin<T extends PayloadConfigLike>(
  options?: DevtoolsBarPluginOptions
): (config: T) => T;
