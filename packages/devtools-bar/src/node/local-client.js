/**
 * "Is this request from the developer's own machine?" — the gate for the
 * dev toolbar and the `/__dev/*` endpoints.
 *
 * A host that runs Portless with `--lan` lets
 * other devices on the network open `https://myapp.local`. Portless proxies them in from
 * 127.0.0.1, which makes the socket address useless on its own: every
 * request looks loopback. Portless APPENDS the real peer to
 * `X-Forwarded-For`, so the last entry is trustworthy even if a client
 * forged earlier ones. A direct connection (no proxy) has no header and
 * the socket address is the client.
 *
 * The address alone is not enough: a page on another site can rebind its own
 * hostname to 127.0.0.1 (DNS rebinding), and a tunnel that doesn't append
 * `X-Forwarded-For` connects from 127.0.0.1 too. Both arrive with a foreign
 * `Host`, so a local client also needs a local `Host`: `localhost`,
 * `*.localhost`, `*.local`, 127.0.0.0/8, `[::1]`, or a name passed to
 * `setExtraLocalHostnames` (the node half's `extraLocalHostnames` option).
 *
 * `DEV_LOCAL_CLIENT_HEADER` (`../protocol.js`) is set by `markLocalClient`
 * on requests from this machine; `shouldRenderDevtoolsBar()` reads it.
 *
 * Its value is a random token generated when this module loads and put in
 * `process.env[DEV_LOCAL_CLIENT_TOKEN_ENV]`. Next's server runs in the
 * custom server's process (and any worker inherits its env), so the gate
 * compares the header with the same value. A constant `1` could be forged
 * wherever this half isn't in front, e.g. plain `next dev -H 0.0.0.0`.
 */
import { randomBytes } from 'node:crypto';

import {
  DEV_LOCAL_CLIENT_HEADER,
  DEV_LOCAL_CLIENT_TOKEN_ENV,
  DEV_PATH_PREFIX,
} from '../protocol.js';

// Overwritten on every load: a value inherited from the shell or a `.env`
// file is never trusted.
process.env[DEV_LOCAL_CLIENT_TOKEN_ENV] = randomBytes(32).toString('hex');

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

export function clientAddress(req) {
  const socketAddress = req.socket.remoteAddress ?? '';
  const forwarded = req.headers['x-forwarded-for'];
  if (LOOPBACK.has(socketAddress) && typeof forwarded === 'string') {
    const hops = forwarded.split(',').map((hop) => hop.trim());
    return hops.at(-1) ?? socketAddress;
  }
  return socketAddress;
}

const LOOPBACK_V4 = /^127(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const BRACKETED_HOST = /^\[([0-9a-f:.]+)\](?::\d+)?$/;
const PLAIN_HOST = /^([^:[\]@,\s/]+)(?::\d+)?$/;

/** @type {readonly string[]} */
let extraLocalHostnames = [];

/**
 * Hostnames besides the built-in local ones that count as this machine, e.g.
 * a `/etc/hosts` alias. The same list as the render gate's.
 *
 * @param {readonly string[] | undefined} names
 */
export function setExtraLocalHostnames(names) {
  extraLocalHostnames = (names ?? []).map((name) => name.trim().toLowerCase());
}

/**
 * The hostname of a `Host` header, without its port; `''` for anything that
 * isn't exactly `name[:port]` or `[ipv6][:port]` (fails closed). The same
 * parser as `hostnameOfHostHeader` in the React half.
 *
 * @param {string | string[] | undefined} host
 */
export function hostnameOfHost(host) {
  if (typeof host !== 'string') {
    return '';
  }
  const h = host.trim().toLowerCase();
  const bracketed = BRACKETED_HOST.exec(h);
  if (bracketed) {
    return `[${bracketed[1]}]`;
  }
  const plain = PLAIN_HOST.exec(h);
  return plain?.[1] ? plain[1].replace(/\.$/, '') : '';
}

/** @param {string} hostname */
export function isLocalHostname(hostname) {
  return (
    hostname !== '' &&
    (extraLocalHostnames.includes(hostname) ||
      hostname === 'localhost' ||
      hostname === '[::1]' ||
      LOOPBACK_V4.test(hostname) ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local'))
  );
}

export const isLocalClient = (req) =>
  LOOPBACK.has(clientAddress(req)) &&
  isLocalHostname(hostnameOfHost(req.headers.host));

/**
 * Strip any client-sent copy of the marker (so it can't be forged from the
 * LAN), then set it to this process's token iff the request really comes
 * from this machine.
 */
export function markLocalClient(req) {
  delete req.headers[DEV_LOCAL_CLIENT_HEADER];
  // Read at mark time, so a second copy of this module (which regenerated
  // the token) can't leave this one marking with a stale value.
  const token = process.env[DEV_LOCAL_CLIENT_TOKEN_ENV];
  if (token && isLocalClient(req)) {
    req.headers[DEV_LOCAL_CLIENT_HEADER] = token;
  }
}

let warnedNotInDevelopment = false;

/**
 * What the node half installs outside `NODE_ENV === 'development'`: nothing.
 * The host's handler runs as is, a client copy of the local-client header is
 * still stripped, and every `/__dev/*` path is a bare 404.
 *
 * @template {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => unknown} H
 * @param {H} handler
 * @param {string} name
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => unknown}
 */
export function notInDevelopment(handler, name) {
  if (!warnedNotInDevelopment) {
    warnedNotInDevelopment = true;
    console.warn(
      `> devtools-bar: ${name} is off because NODE_ENV is ${JSON.stringify(process.env.NODE_ENV ?? null)}, not "development". ` +
        'Set NODE_ENV=development before server.js loads the node half.'
    );
  }
  return (req, res) => {
    delete req.headers[DEV_LOCAL_CLIENT_HEADER];
    if (req.url?.startsWith(DEV_PATH_PREFIX)) {
      res.writeHead(404).end();
      return;
    }
    return handler(req, res);
  };
}
