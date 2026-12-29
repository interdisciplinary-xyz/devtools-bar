import { requestKey } from '../request-log/request-key';
import type { RequestLogEntry } from '../request-log/request-log.constants';
import { longestRequestChain } from '../request-suggestions/request-suggestions';
import { normalizeRoutePath } from '../route-inventory';
import {
  ROUTE_MAP_GRAPHQL_VARIANTS,
  ROUTE_MAP_VERSION,
  type RouteMap,
  type RouteMapGraphql,
  type RouteMapPath,
  type RouteMapRequest,
} from './route-map.constants';

/**
 * Whether a request-log `page` names a web page. Background work (`null`),
 * framework endpoints and API routes hit directly are not routes to map.
 */
export const isPagePath = (page: string | null): page is string =>
  page !== null && !page.startsWith('/_next/') && !page.startsWith('/api/');

export const createRouteMap = (now: number): RouteMap => ({
  version: ROUTE_MAP_VERSION,
  startedAt: now,
  paths: {},
  aliases: {},
  redirects: {},
});

/** The path data for `path` is recorded under (itself, or its alias target). */
export const resolveRoutePath = (map: RouteMap, path: string): string => {
  const normalized = normalizeRoutePath(path);
  return map.aliases[normalized] ?? normalized;
};

const isRecord = (value: unknown): value is Record<string, never> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Restore a stored run; anything unreadable or from another version starts fresh. */
export function parseRouteMap(raw: string | null, now: number): RouteMap {
  if (!raw) {
    return createRouteMap(now);
  }
  try {
    const parsed = JSON.parse(raw) as Partial<RouteMap>;
    if (
      parsed.version === ROUTE_MAP_VERSION &&
      typeof parsed.startedAt === 'number' &&
      parsed.paths &&
      typeof parsed.paths === 'object'
    ) {
      // Drop entries that aren't path records (a hand edit, or a shape
      // change that forgot the version bump): one bad entry must not throw
      // on every request. Runs saved before aliases/redirects existed get {}.
      const paths = Object.fromEntries(
        Object.entries(parsed.paths).filter(
          ([, entry]) =>
            isRecord(entry) &&
            isRecord((entry as Partial<RouteMapPath>).requests)
        )
      ) as RouteMap['paths'];
      return {
        ...(parsed as RouteMap),
        paths,
        aliases: isRecord(parsed.aliases) ? parsed.aliases : {},
        redirects: isRecord(parsed.redirects) ? parsed.redirects : {},
      };
    }
  } catch {
    // fall through
  }
  return createRouteMap(now);
}

const emptyPath = (path: string, now: number): RouteMapPath => ({
  path,
  visits: 0,
  firstSeenAt: now,
  lastVisitedAt: null,
  requests: {},
});

export function withVisit(
  map: RouteMap,
  rawPath: string,
  now: number
): RouteMap {
  const path = resolveRoutePath(map, rawPath);
  const current = map.paths[path] ?? emptyPath(path, now);
  return {
    ...map,
    paths: {
      ...map.paths,
      [path]: { ...current, visits: current.visits + 1, lastVisitedAt: now },
    },
  };
}

/**
 * Fold settled request-log entries into the map, skipping ids already
 * recorded and anything not tied to a web page (see `isPagePath`). Returns the new map and the ids
 * it consumed; `map` is returned as-is when nothing changed.
 */
export function withRequests(
  map: RouteMap,
  entries: readonly RequestLogEntry[],
  recordedIds: ReadonlySet<string>,
  now: number
): { map: RouteMap; consumed: string[] } {
  const consumed: string[] = [];
  let paths = map.paths;

  for (const entry of entries) {
    if (
      entry.status === 'pending' ||
      entry.measuring ||
      !isPagePath(entry.page) ||
      recordedIds.has(entry.id)
    ) {
      continue;
    }
    consumed.push(entry.id);
    const path = resolveRoutePath(map, entry.page);
    const current = paths[path] ?? emptyPath(path, now);
    const key = requestKey(entry);
    const previous = current.requests[key];
    const maxOf = (a: number | null | undefined, b: number | null) =>
      a == null ? b : b == null ? a : Math.max(a, b);

    paths = {
      ...paths,
      [path]: {
        ...current,
        requests: {
          ...current.requests,
          [key]: {
            key,
            source: entry.source,
            method: entry.method,
            url: entry.url,
            via: entry.via,
            count: (previous?.count ?? 0) + 1,
            lastStatus: entry.status,
            sizeBytes: maxOf(previous?.sizeBytes, entry.sizeBytes),
            maxDurationMs: maxOf(previous?.maxDurationMs, entry.durationMs),
            ...(entry.graphql
              ? {
                  graphql: mergeGraphql(
                    previous?.graphql,
                    entry.graphql,
                    entry.graphqlErrors
                  ),
                }
              : {}),
          },
        },
      },
    };
  }

  return consumed.length
    ? { map: { ...map, paths }, consumed }
    : { map, consumed };
}

/** The operation's record, with this entry's variables and errors folded in. */
const mergeGraphql = (
  previous: RouteMapGraphql | undefined,
  operation: NonNullable<RequestLogEntry['graphql']>,
  errors: number | undefined
): RouteMapGraphql => {
  const variants = previous?.variants ?? [];
  return {
    name: operation.name,
    type: operation.type,
    depth: Math.max(previous?.depth ?? 0, operation.depth),
    introspection: operation.introspection,
    excerpt: operation.excerpt,
    queryHash: operation.queryHash,
    variants:
      variants.includes(operation.variablesHash) ||
      variants.length >= ROUTE_MAP_GRAPHQL_VARIANTS
        ? variants
        : [...variants, operation.variablesHash],
    maxErrors: Math.max(previous?.maxErrors ?? 0, errors ?? 0),
  };
};

const maxOrNull = (a: number | null, b: number | null) =>
  a === null ? b : b === null ? a : Math.max(a, b);

const mergeRequests = (
  into: Record<string, RouteMapRequest>,
  from: Record<string, RouteMapRequest>
): Record<string, RouteMapRequest> => {
  const merged = { ...into };
  for (const [key, request] of Object.entries(from)) {
    const existing = merged[key];
    merged[key] = existing
      ? {
          ...request,
          count: existing.count + request.count,
          sizeBytes: maxOrNull(existing.sizeBytes, request.sizeBytes),
          maxDurationMs: maxOrNull(
            existing.maxDurationMs,
            request.maxDurationMs
          ),
          ...(existing.graphql && request.graphql
            ? {
                graphql: {
                  ...request.graphql,
                  depth: Math.max(
                    existing.graphql.depth,
                    request.graphql.depth
                  ),
                  variants: [
                    ...new Set([
                      ...existing.graphql.variants,
                      ...request.graphql.variants,
                    ]),
                  ].slice(0, ROUTE_MAP_GRAPHQL_VARIANTS),
                  maxErrors: Math.max(
                    existing.graphql.maxErrors,
                    request.graphql.maxErrors
                  ),
                },
              }
            : {}),
        }
      : request;
  }
  return merged;
};

/**
 * `landed` is the same page as the route `target` under another URL (a
 * slug-translated redirect): fold everything already recorded for `landed`
 * into `target`, and route future visits/requests there.
 */
export function withAlias(
  map: RouteMap,
  landedPath: string,
  targetPath: string,
  now: number
): RouteMap {
  const landed = normalizeRoutePath(landedPath);
  const target = normalizeRoutePath(targetPath);
  if (landed === target) {
    return map;
  }
  const { [landed]: moved, ...paths } = map.paths;
  const current = paths[target] ?? emptyPath(target, now);
  return {
    ...map,
    aliases: { ...map.aliases, [landed]: target },
    paths: {
      ...paths,
      [target]: moved
        ? {
            ...current,
            visits: current.visits + moved.visits,
            firstSeenAt: Math.min(current.firstSeenAt, moved.firstSeenAt),
            lastVisitedAt: maxOrNull(
              current.lastVisitedAt,
              moved.lastVisitedAt
            ),
            requests: mergeRequests(current.requests, moved.requests),
          }
        : current,
    },
  };
}

/** `from` redirected to another known route `to` — tested, data stays put. */
export const withRedirect = (
  map: RouteMap,
  from: string,
  to: string
): RouteMap => ({
  ...map,
  redirects: {
    ...map.redirects,
    [normalizeRoutePath(from)]: normalizeRoutePath(to),
  },
});

/**
 * Keep, per route, the longest waterfall seen among this document's settled
 * requests for it (`longestRequestChain`). Returns the same map when no
 * route got a longer chain, so callers can skip a save.
 */
export function withLongestChains(
  map: RouteMap,
  entries: readonly RequestLogEntry[]
): RouteMap {
  const byPath = new Map<string, RequestLogEntry[]>();
  for (const entry of entries) {
    if (entry.status === 'pending' || !isPagePath(entry.page)) {
      continue;
    }
    const path = resolveRoutePath(map, entry.page);
    byPath.set(path, [...(byPath.get(path) ?? []), entry]);
  }
  let paths = map.paths;
  for (const [path, pageEntries] of byPath) {
    const current = paths[path];
    const chain = longestRequestChain(pageEntries);
    if (
      current &&
      chain.length > (current.longestChain?.length ?? 0) &&
      chain.length > 1
    ) {
      paths = { ...paths, [path]: { ...current, longestChain: chain } };
    }
  }
  return paths === map.paths ? map : { ...map, paths };
}
