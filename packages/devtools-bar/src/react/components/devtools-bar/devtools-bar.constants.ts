import type { ReactNode } from 'react';

/**
 * The bar's layer: below a typical admin bar (9999) and every modal overlay,
 * so modals still cover it. Package-owned so it doesn't depend on the host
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
  TOGGLE: 'devtools-bar-toggle',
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
   * build), so it is hidden there. From respect.click.
   */
  devOnly?: boolean;
  /** Open in a new tab (empatalk's default). Same tab otherwise. */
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

/** A legacy storage key whose value is migrated once into the new one. */
export type DevtoolsBarLegacyFoldKey = {
  key: string;
  /** The value that meant "folded" (`'folded'` in youdesc/respect, `'1'` in empatalk). */
  foldedValue: string;
};

export type DevtoolsBarFeatures = {
  /** Viewport size + active breakpoint. Default on. */
  viewport?: boolean;
  /** Current pathname. Default on. */
  pathname?: boolean;
  /** User email · plan · role. Default on when `user` is passed. */
  user?: boolean;
  /**
   * The API logger row (live browser + server requests). Default on under
   * `next dev`, off in a local production build (the node half isn't there).
   */
  requestLogger?: boolean;
  /** The route-map view, coverage and autoplay inside the logger. Default = requestLogger. */
  routeMap?: boolean;
};

/**
 * Which page shell the bar is in: youdesc's `/app` (content beside a
 * sidebar), the public `site`, or Payload's `/admin`. The bar itself does
 * nothing with it except expose it as `data-shell` on the root, for host
 * CSS and tests. Line `dev` up with the content edge through `insetStart`.
 */
export type DevtoolsBarShell = 'site' | 'app' | 'admin';

export type DevtoolsBarProps = {
  /** `youdesc` | `respect.click` | `empatalk` | …: shown in the info row. */
  appId: string;
  /** Shown beside the app id, e.g. empatalk's active brand. */
  brandLabel?: string;
  links: readonly DevtoolsBarLink[];
  /** Namespace for localStorage/sessionStorage keys. Default `dev_`. */
  storagePrefix?: string;
  /** Fold keys from before the package, read once and migrated. */
  legacyFoldKeys?: readonly DevtoolsBarLegacyFoldKey[];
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
    /** e.g. youdesc's assistant status. After the links. */
    status?: ReactNode;
    /** The host's language switcher. */
    locale?: ReactNode;
    /** Anything else, at the very end of the action group. */
    end?: ReactNode;
  };
  features?: DevtoolsBarFeatures;
  breakpoints?: Readonly<Record<string, number>>;
  shell?: DevtoolsBarShell;
  /**
   * CSS length the bar's content is inset by on the inline-start side, so
   * the word `dev` lines up with the page's content edge (youdesc's
   * `CHROME_GUTTER`). Default `0px`.
   */
  insetStart?: string;
  /** In-flow spacer so the fixed bar never hides the page's last row. Default true. */
  spacer?: boolean;
  zIndex?: number;
  /**
   * Leave room at the inline start for Next's dev-indicator badge (the "N",
   * bottom-left under `next dev`), which otherwise covers the `dev` toggle.
   * Default: on under `next dev`. Turn off if the app moved or disabled the
   * badge (`devIndicators` in next.config).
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
