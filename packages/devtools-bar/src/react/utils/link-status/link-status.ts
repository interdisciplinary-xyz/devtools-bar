/**
 * Whether a bar link's page exists in this app. `missing` only on a clear
 * "not here" (404 / 410); a redirect (e.g. to a sign-in page), a 401/403 or
 * a 5xx means the route exists. `unknown` when the check could not run.
 */
export type LinkStatus = 'checking' | 'ok' | 'missing' | 'unknown';

export const linkStatusFromHttp = (status: number): LinkStatus =>
  status === 404 || status === 410 ? 'missing' : 'ok';

/** Same-origin hrefs only: another site's pages are not this app's to check. */
export const isCheckableHref = (href: string, origin: string): boolean => {
  try {
    return new URL(href, origin).origin === origin;
  } catch {
    return false;
  }
};

/** One check per href per page load, shared by every open of the panel. */
const cache = new Map<string, Promise<LinkStatus>>();

export function checkLink(
  href: string,
  fetchImpl: typeof fetch
): Promise<LinkStatus> {
  let pending = cache.get(href);
  if (!pending) {
    pending = fetchImpl(href, {
      method: 'HEAD',
      cache: 'no-store',
      redirect: 'manual',
    })
      .then((response) =>
        // `redirect: 'manual'` answers an opaque redirect with status 0.
        response.type === 'opaqueredirect'
          ? 'ok'
          : linkStatusFromHttp(response.status)
      )
      .catch((): LinkStatus => 'unknown');
    cache.set(href, pending);
  }
  return pending;
}

/** Tests only. */
export const clearLinkStatusCache = () => cache.clear();
