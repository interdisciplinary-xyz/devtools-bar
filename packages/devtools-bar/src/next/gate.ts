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
 *   never even ships it.
 * - `dev-or-local-host`: also on a LOCAL production build (`next start` on
 *   loopback), so you can check a prod build with the bar on. The code then
 *   ships as a lazy chunk.
 *   The production check trusts the `Host` header, which the client writes.
 *   That is only safe where something in front routes by Host and never sends
 *   a request carrying `Host: localhost` to the app (Vercel). A `next start`
 *   that a LAN (or the internet) can reach directly is NOT protected: anyone
 *   can send `Host: localhost`. Bind such a server to 127.0.0.1, or use
 *   `dev-only`.
 */
export type DevtoolsBarGateMode = 'dev-only' | 'dev-or-local-host';

/**
 * How a dev-server request proves it comes from this machine:
 * - `header`: the node half (`./node`, custom `server.js`) set
 *   `x-dev-local-client` to its per-process token
 *   (`process.env.DEVTOOLS_BAR_LOCAL_TOKEN`) after stripping any client copy.
 *   Survives Portless `--lan`, where every request arrives from 127.0.0.1.
 *   Without the node half there is no token, so nothing is shown.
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
  /**
   * More opt-out cookie names (value `off`) besides `devtools_bar`, e.g. a
   * name an app's test suite already sets.
   */
  optOutCookies?: readonly string[];
  /** @deprecated Renamed `optOutCookies`; kept until 1.0. */
  legacyOptOutCookies?: readonly string[];
  /**
   * Extra hostnames trusted for a LOCAL PRODUCTION build in
   * `dev-or-local-host` mode, e.g. `myapp.local`. Loopback is always trusted.
   */
  extraLocalHostnames?: readonly string[];
};

export type DevtoolsBarGateInput = {
  nodeEnv: string | undefined;
  host: string | null | undefined;
  localClientHeader: string | null | undefined;
  /**
   * The node half's per-process token (`process.env[DEV_LOCAL_CLIENT_TOKEN_ENV]`).
   * `localClient: 'header'` accepts only a header equal to it; missing → hidden.
   */
  localClientToken?: string | null | undefined;
  cookie: (name: string) => string | undefined;
};

export type DevtoolsBarGateDecision = {
  render: boolean;
  /** Why — for the playground's gate inspector and for tests. */
  reason: string;
};

/** Equal strings, compared without an early exit. */
const sameToken = (a: string, b: string): boolean => {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
};

const LOOPBACK =
  /^(localhost|\[::1\]|::1|127(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3})$/;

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
    optOutCookies = [],
    legacyOptOutCookies = [],
    extraLocalHostnames = [],
  } = options;

  if (isTest && !showInTests) {
    return { render: false, reason: 'test runner' };
  }
  for (const name of [
    DEVTOOLS_BAR_OPT_OUT_COOKIE,
    ...optOutCookies,
    ...legacyOptOutCookies,
  ]) {
    if (input.cookie(name) === DEVTOOLS_BAR_OPT_OUT_VALUE) {
      return { render: false, reason: `opt-out cookie ${name}=off` };
    }
  }

  const hostname = hostnameOfHostHeader(input.host);

  if (input.nodeEnv === 'development') {
    if (localClient === 'header') {
      const token = input.localClientToken;
      if (!token) {
        return {
          render: false,
          reason: 'dev server, no local-client token (node half not loaded)',
        };
      }
      return typeof input.localClientHeader === 'string' &&
        sameToken(input.localClientHeader, token)
        ? { render: true, reason: 'dev server, local client (header)' }
        : {
            render: false,
            reason: 'dev server, not marked local by the node half',
          };
    }
    return isLocalHostname(hostname)
      ? { render: true, reason: `dev server, local host ${hostname}` }
      : {
          render: false,
          reason: `dev server, non-local host ${hostname || '∅'}`,
        };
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
