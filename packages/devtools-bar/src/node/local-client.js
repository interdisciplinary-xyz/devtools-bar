/**
 * "Is this request from the developer's own machine?" — the gate for the
 * dev toolbar and the `/__dev/*` endpoints.
 *
 * A host that runs Portless with `--lan` (empatalk's `pnpm start:dev`) lets
 * other devices on the network open `https://myapp.local`. Portless proxies them in from
 * 127.0.0.1, which makes the socket address useless on its own: every
 * request looks loopback. Portless APPENDS the real peer to
 * `X-Forwarded-For`, so the last entry is trustworthy even if a client
 * forged earlier ones. A direct connection (no proxy) has no header and
 * the socket address is the client.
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

export const isLocalClient = (req) => LOOPBACK.has(clientAddress(req));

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
