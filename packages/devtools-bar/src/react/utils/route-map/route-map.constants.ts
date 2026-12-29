import type { GraphqlOperationType } from '../graphql-operation/graphql-operation.constants';
import type {
  RequestLogSource,
  RequestLogStatus,
} from '../request-log/request-log.constants';

/** One distinct request (source + method + URL) made on behalf of a path. */
export type RouteMapRequest = {
  key: string;
  source: RequestLogSource;
  method: string;
  url: string;
  /** Server only: the route that made it (e.g. `/api/pages`, `… (prefetch)`). */
  via: string | null;
  /** Times it was made, across every recorded visit. */
  count: number;
  lastStatus: RequestLogStatus;
  /** Largest response seen, in bytes (`null` = never measurable). */
  sizeBytes: number | null;
  maxDurationMs: number | null;
  /** GraphQL requests only: one entry per operation, not per endpoint. */
  graphql?: RouteMapGraphql;
};

/** What the route map keeps of a GraphQL operation across visits. */
export type RouteMapGraphql = {
  name: string | null;
  type: GraphqlOperationType;
  depth: number;
  introspection: boolean;
  excerpt: string;
  queryHash: string;
  /** Distinct variable sets seen (capped): many = the same query per item. */
  variants: string[];
  /** Most `errors` seen in one response. */
  maxErrors: number;
};

export type RouteMapPath = {
  path: string;
  /** Page views recorded. `0` = only prefetched from another page so far. */
  visits: number;
  firstSeenAt: number;
  lastVisitedAt: number | null;
  requests: Record<string, RouteMapRequest>;
  /**
   * The longest run of requests seen on one visit, each starting right after
   * the previous one ended (`RouteMapRequest` keys): a waterfall. Optional so
   * runs stored before it still parse.
   */
  longestChain?: string[];
};

/** The persisted test run. */
export type RouteMap = {
  version: typeof ROUTE_MAP_VERSION;
  startedAt: number;
  paths: Record<string, RouteMapPath>;
  /**
   * Landed path → the route it stands in for, learned when a link to a
   * sitemap route redirected to a URL the inventory doesn't list (e.g.
   * `/pl/how-to-work-with-me` → `/pl/jak-ze-mna-pracowac`). Visits and
   * requests on the landed path are recorded under the route.
   */
  aliases: Record<string, string>;
  /**
   * Route → the OTHER known route it redirected to (e.g. `/app/account` →
   * `/` when signed out). The route counts as tested; its data stays with
   * the destination.
   */
  redirects: Record<string, string>;
};

/** A route-map link click, awaiting the landing page to confirm it. */
export type PendingRouteNavigation = {
  target: string;
  at: number;
};

export type RouteMapState = {
  /** The storage key `map` was read from (see `getState` in route-map.ts). */
  loadedKey: string;
  map: RouteMap;
  listeners: Set<() => void>;
  /** Request-log entry ids already folded in (per document). */
  recordedIds: Set<string>;
  installed: boolean;
  saveTimer: ReturnType<typeof setTimeout> | null;
  /** Set when localStorage refused the write (quota / blocked). */
  storageError: boolean;
};

export const ROUTE_MAP_VERSION = 1;

/** On `window` so HMR re-evaluations share one state, like the request log. */
export const ROUTE_MAP_GLOBAL_KEY = Symbol.for(
  'interdisciplinary.devtools-bar.routeMap'
);

export const ROUTE_MAP_SAVE_DEBOUNCE_MS = 400;

/** Variable sets kept per GraphQL operation: enough to call it per-item. */
export const ROUTE_MAP_GRAPHQL_VARIANTS = 10;

/** A pending navigation older than this is stale (the tab was left). */
export const PENDING_ROUTE_NAVIGATION_TTL_MS = 30_000;
