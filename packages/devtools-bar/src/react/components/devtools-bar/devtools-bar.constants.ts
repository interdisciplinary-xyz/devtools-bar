import type { ReactNode } from 'react';

import type { GraphqlEndpoint } from '../../utils/graphql-operation';
import type { LauncherCorner } from '../../utils/launcher-corner';

/**
 * The launcher's and panel's layer: below a typical admin bar (9999) and
 * every modal overlay, so modals still cover them. Package-owned so it doesn't depend on the host
 * app's z-index scale. Override with `zIndex`.
 */
export const DEVTOOLS_BAR_Z_INDEX = 9998;

/** Tailwind's default min-widths: what all three apps were built against. */
export const DEFAULT_BREAKPOINTS: Readonly<Record<string, number>> = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

/** Stable test ids. Consumers' unit and e2e tests depend on these. */
export const DEVTOOLS_BAR_TEST_IDS = {
  ROOT: 'devtools-bar',
  /** The floating launcher button (opens and closes the panel). */
  TOGGLE: 'devtools-bar-toggle',
  PANEL: 'devtools-bar-panel',
  LINK: (slug: string) => `devtools-bar-link-${slug}`,
  SWITCH: (id: string) => `devtools-bar-switch-${id}`,
} as const;

/** The signed-in user, as far as the bar shows it (null = anonymous). */
export type DevtoolsBarUser = {
  email?: string | null;
  plan?: string | null;
  role?: string | null;
} | null;

export type DevtoolsBarLink = {
  label: string;
  href: string;
  /**
   * The page only exists under `next dev` (it 404s in a local production
   * build), so it is hidden there.
   */
  devOnly?: boolean;
  /** Open in a new tab. Same tab otherwise. */
  newTab?: boolean;
};

/**
 * A host-app setting rendered as a segmented control (a product release, a
 * feature variant, a fake user…). The bar only draws it; the host owns what
 * a value means and what `onChange` does.
 */
export type DevtoolsBarSwitch = {
  /** Stable key, also used for the test id. */
  id: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string; title?: string }[];
  onChange: (value: string) => void;
};

export type DevtoolsBarFeatures = {
  /** Viewport size + active breakpoint. Default on. */
  viewport?: boolean;
  /** Current pathname. Default on. */
  pathname?: boolean;
  /** User email · plan · role. Default on when `user` is passed. */
  user?: boolean;
  /**
   * The API page (live browser + server requests). Default on under
   * `next dev`, off in a local production build (the node half isn't there).
   */
  requestLogger?: boolean;
  /**
   * The app runs the node half in a custom `server.js`: poll the dev
   * server's own outgoing requests (`/__dev/request-log`) and take the route
   * map's routes from `/__dev/routes` (sitemap + every `page.tsx`). Turn it
   * off in an app that runs plain `next dev`: no server log, and the route
   * map reads `/sitemap.xml` from the browser instead. Default on.
   */
  serverRequestLog?: boolean;
  /** The route-map view, coverage and autoplay inside the logger. Default = requestLogger. */
  routeMap?: boolean;
  /** Extra distance in px between the launcher and its corner (default 0, on top of 20px, Next's own). */
  launcherOffset?: number;
};

/**
 * Which page shell the bar is in: an `app` area (content beside a
 * sidebar), the public `site`, or Payload's `/admin`. The bar itself does
 * nothing with it except expose it as `data-shell` on the root, for host
 * CSS and tests.
 */
export type DevtoolsBarShell = 'site' | 'app' | 'admin';

export type DevtoolsBarProps = {
  /** The app's name, shown as the panel's title. */
  appId: string;
  /** Shown beside the app id, e.g. the active brand or tenant. */
  brandLabel?: string;
  /**
   * The menu's links. Opening the panel checks each same-origin one with a
   * `HEAD` request (✕ when it 404s); Next answers `HEAD` by running the
   * route's `GET`, so link only to pages whose `GET` has no side effects.
   */
  links: readonly DevtoolsBarLink[];
  /** Namespace for localStorage/sessionStorage keys. Default `dev_`. */
  storagePrefix?: string;
  user?: DevtoolsBarUser;
  /** The active locale and every routed locale (non-default ones are URL prefixes). */
  locale?: string;
  locales?: readonly string[];
  defaultLocale?: string;
  switches?: readonly DevtoolsBarSwitch[];
  /**
   * Pre-rendered nodes from the host, usually server components (a client
   * module importing them directly could drag server-only code in).
   */
  slots?: {
    /** e.g. a background job's status. In the panel's menu, under the readouts. */
    status?: ReactNode;
    /** The host's language switcher. In the panel's menu. */
    locale?: ReactNode;
    /** Anything else, after the other slots. */
    end?: ReactNode;
  };
  features?: DevtoolsBarFeatures;
  /**
   * GraphQL endpoints. `endpoints`: paths (`/api/graphql`) or patterns tested
   * against a request's path. Default: any path ending in `/graphql`, which
   * covers Payload's `/api/graphql`.
   */
  graphql?: { endpoints?: readonly GraphqlEndpoint[] };
  breakpoints?: Readonly<Record<string, number>>;
  shell?: DevtoolsBarShell;
  /** The corner the launcher starts in, until the developer drags it. Default `bottom-right`. */
  defaultCorner?: LauncherCorner;
  zIndex?: number;
  /**
   * In the bottom-left corner, sit above Next's dev-indicator badge (the
   * "N", bottom-left under `next dev`) instead of on it. Default: on under
   * `next dev`. Turn off if the app moved or disabled the badge
   * (`devIndicators` in next.config).
   */
  reserveNextIndicator?: boolean;
  /**
   * The same list as the server gate's `extraLocalHostnames`. The bar also
   * checks `window.location.hostname` before drawing, and that check knows
   * only loopback, `*.local` and `*.localhost`: a name outside those (e.g.
   * `myapp.test`) must be passed here too, or the gate says yes and the bar
   * draws nothing.
   */
  extraLocalHostnames?: readonly string[];
};
