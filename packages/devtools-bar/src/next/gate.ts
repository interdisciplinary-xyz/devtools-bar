import {
  DEVTOOLS_BAR_OPT_OUT_COOKIE,
  DEVTOOLS_BAR_OPT_OUT_VALUE,
} from '../protocol.js';
import {
  hostnameOfHostHeader,
  isLocalHostname,
} from '../react/utils/is-local-hostname';

/**
 * - `dev-only`: only under `next dev`. A production build never renders the
 *   bar, and with the host's dynamic import inside a `NODE_ENV` branch it
 *   never even ships it (empatalk's policy).
 * - `dev-or-local-host`: also on a LOCAL production build (`next start` on
 *   loopback), so you can check a prod build with the bar on (youdesc and
 *   respect.click's policy). The code then ships as a lazy chunk.
 */
export type DevtoolsBarGateMode = 'dev-only' | 'dev-or-local-host';

/**
 * How a dev-server request proves it comes from this machine:
 * - `header`: the node half (`./node`, custom `server.js`) set
 *   `x-dev-local-client: 1` after stripping any client copy. Survives
 *   Portless `--lan`, where every request arrives from 127.0.0.1.
 * - `host`: the `Host` header is a local name. For apps without the node
 *   half. A LAN device opening `myapp.local` passes, so prefer `header`.
 */
export type DevtoolsBarLocalClientCheck = 'header' | 'host';

export type DevtoolsBarGateOptions = {
  mode?: DevtoolsBarGateMode;
  localClient?: DevtoolsBarLocalClientCheck;
  /** True under the app's test runner; the bar is hidden unless `showInTests`. */
  isTest?: boolean;
  showInTests?: boolean;
  /** Extra opt-out cookie names (value `off`), e.g. respect.click's `dev-bar`. */
  legacyOptOutCookies?: readonly string[];
  /**
   * Extra hostnames trusted for a LOCAL PRODUCTION build in
   * `dev-or-local-host` mode, e.g. `youdesc.local`. Loopback is always trusted.
   */
  extraLocalHostnames?: readonly string[];
};

export type DevtoolsBarGateInput = {
  nodeEnv: string | undefined;
  host: string | null | undefined;
  localClientHeader: string | null | undefined;
  cookie: (name: string) => string | undefined;
};

export type DevtoolsBarGateDecision = {
  render: boolean;
  /** Why — for the playground's gate inspector and for tests. */
  reason: string;
};

const LOOPBACK = /^(localhost|\[::1\]|::1|127(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3})$/;

/**
 * THE render decision. Pure, so every row of the ship-check matrix is a unit
 * test. Fails closed: anything not positively local is hidden.
 *
 * Never reads `X-Forwarded-Host`: a deployment behind a proxy would let a
 * client claim `localhost` through it.
 */
export function decideDevtoolsBar(
  input: DevtoolsBarGateInput,
  options: DevtoolsBarGateOptions = {}
): DevtoolsBarGateDecision {
  const {
    mode = 'dev-only',
    localClient = 'host',
    isTest = false,
    showInTests = false,
    legacyOptOutCookies = [],
    extraLocalHostnames = [],
  } = options;

  if (isTest && !showInTests) {
    return { render: false, reason: 'test runner' };
  }
  for (const name of [DEVTOOLS_BAR_OPT_OUT_COOKIE, ...legacyOptOutCookies]) {
    if (input.cookie(name) === DEVTOOLS_BAR_OPT_OUT_VALUE) {
      return { render: false, reason: `opt-out cookie ${name}=off` };
    }
  }

  const hostname = hostnameOfHostHeader(input.host);

  if (input.nodeEnv === 'development') {
    if (localClient === 'header') {
      return input.localClientHeader === '1'
        ? { render: true, reason: 'dev server, local client (header)' }
        : { render: false, reason: 'dev server, not marked local by the node half' };
    }
    return isLocalHostname(hostname)
      ? { render: true, reason: `dev server, local host ${hostname}` }
      : { render: false, reason: `dev server, non-local host ${hostname || '∅'}` };
  }

  if (mode !== 'dev-or-local-host') {
    return { render: false, reason: 'production build (dev-only mode)' };
  }
  const trusted =
    LOOPBACK.test(hostname) ||
    extraLocalHostnames.map((h) => h.toLowerCase()).includes(hostname);
  return trusted
    ? { render: true, reason: `local production build on ${hostname}` }
    : { render: false, reason: `production build on ${hostname || '∅'}` };
}
