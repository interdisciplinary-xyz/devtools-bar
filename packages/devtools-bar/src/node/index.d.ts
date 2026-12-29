import type { IncomingMessage, ServerResponse } from 'node:http';

/** A Node request handler, such as the one `next()` returns from `getRequestHandler()`. */
export type DevRequestHandler = (
  req: IncomingMessage,
  res: ServerResponse
) => unknown;

export type DevRequestLogOptions = {
  /** The port the dev server listens on (its own origin). */
  port: number;
  /** Absolute path of the App Router directory whose `page.tsx` files make up the route map. */
  appDir: string;
  /** The dynamic locale segment to drop from route patterns. Default `'[locale]'`. */
  localeSegment?: string;
  /**
   * Hostnames besides `localhost`, `*.localhost`, `*.local` and loopback IPs that reach this
   * machine (the render gate's list). Requests under any other `Host` are never local clients.
   */
  extraLocalHostnames?: readonly string[];
};

export type DevWarmUpOptions = {
  port: number;
  /** A cheap path of the host app to request once the server listens. */
  path: string;
};

/**
 * Serve `/__dev/*` to local clients and log the server's outgoing requests per
 * page. Installs nothing unless `NODE_ENV === 'development'` when called.
 */
export declare function withDevRequestLog<H extends DevRequestHandler>(
  handler: H,
  options: DevRequestLogOptions
): DevRequestHandler;

/** Hold requests until the app's first compile is done, then start it from `start()`. */
export declare function withDevWarmUp<H extends DevRequestHandler>(
  handler: H,
  options: DevWarmUpOptions
): { handler: DevRequestHandler; start: () => void };
