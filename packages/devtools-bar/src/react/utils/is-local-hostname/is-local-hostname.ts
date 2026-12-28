/**
 * Whether a hostname is this machine (or a dev-only `.local`/`.localhost`
 * alias such as Portless's `myapp.local`).
 *
 * Union of the three apps' former lists: empatalk's `localhost` / `[::1]` /
 * `*.local` / `*.localhost`, plus youdesc's observation that ALL of
 * 127.0.0.0/8 is loopback, not only 127.0.0.1.
 */
const LOCAL_HOSTNAMES = new Set(['localhost', '[::1]', '::1']);

const LOOPBACK_V4 = /^127(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

export function isLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '');
  return (
    LOCAL_HOSTNAMES.has(host) ||
    LOOPBACK_V4.test(host) ||
    host.endsWith('.localhost') ||
    host.endsWith('.local')
  );
}

/**
 * The hostname of a `Host` header value, without its port or a trailing dot.
 * `[::1]:3000` → `[::1]`, `localhost:3000` → `localhost`.
 */
export function hostnameOfHostHeader(host: string | null | undefined): string {
  if (typeof host !== 'string') {
    return '';
  }
  const h = host.trim().toLowerCase();
  return (
    h.startsWith('[') ? h.slice(0, h.indexOf(']') + 1) : (h.split(':')[0] ?? '')
  ).replace(/\.$/, '');
}
