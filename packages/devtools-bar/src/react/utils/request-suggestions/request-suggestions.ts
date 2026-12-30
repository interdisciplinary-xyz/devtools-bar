import type { RequestLogEntry } from '../request-log';
import { requestKey } from '../request-log/request-key';
import type {
  RouteMap,
  RouteMapRequest,
} from '../route-map/route-map.constants';
import {
  DUPLICATE_PER_VISIT,
  GRAPHQL_DEPTH,
  GRAPHQL_MERGE_OPERATIONS,
  GRAPHQL_PER_ITEM_VARIANTS,
  HEAVY_BYTES,
  N_PLUS_ONE_URLS,
  REQUEST_SUGGESTION_RULES,
  type RequestSuggestion,
  type RequestSuggestionSeverity,
  SLOW_MS,
  WATERFALL_GAP_MS,
  WATERFALL_LENGTH,
  WATERFALL_MAX_ENTRIES,
} from './request-suggestions.constants';

const ID_SEGMENT =
  /^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{24}|[0-9a-f]{12,})$/i;

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/**
 * The URL with every id-like path segment or query value (a number, UUID,
 * Mongo ObjectId, long hex; in the query a number only under an `…id` key,
 * since `depth=0` and `limit=10` are not ids) replaced by `:id`, so `/api/posts/1` and
 * `/api/posts/2` share `/api/posts/:id`.
 */
export function urlTemplate(url: string): string {
  const [rawPath = '', query] = url.split('?', 2);
  const path = rawPath
    .split('/')
    .map((segment) => (ID_SEGMENT.test(segment) ? ':id' : segment))
    .join('/');
  if (!query) {
    return path;
  }
  const params = query
    .split('&')
    .map((pair) => {
      const [key, value = ''] = pair.split('=', 2);
      const decoded = safeDecode(value);
      const isId = /^\d+$/.test(decoded)
        ? /id$/i.test(key ?? '')
        : ID_SEGMENT.test(decoded);
      return `${key}=${isId ? ':id' : value}`;
    })
    .sort();
  return `${path}?${params.join('&')}`;
}

/** Framework traffic the app's code doesn't write: not worth a suggestion. */
const isFrameworkRequest = (url: string) =>
  url.includes('/_next/') || /[?&]_rsc=/.test(url);

/**
 * The request-log keys of the longest chain among `entries` in which each
 * request starts no more than `WATERFALL_GAP_MS` after the previous one
 * ended, one source at a time: requests that look like they waited for each
 * other. Entries still pending, or without a duration, can't be placed.
 */
export function longestRequestChain(
  entries: readonly RequestLogEntry[]
): string[] {
  let best: string[] = [];
  for (const source of ['browser', 'server'] as const) {
    const timed = entries
      .filter(
        (entry) =>
          entry.source === source &&
          entry.durationMs !== null &&
          entry.status !== 'pending' &&
          !isFrameworkRequest(entry.url)
      )
      .slice(-WATERFALL_MAX_ENTRIES)
      .sort((a, b) => a.startedAt - b.startedAt);
    const length: number[] = [];
    const previous: number[] = [];
    timed.forEach((entry, i) => {
      length[i] = 1;
      previous[i] = -1;
      for (let j = 0; j < i; j += 1) {
        const before = timed[j]!;
        const gap = entry.startedAt - (before.startedAt + before.durationMs!);
        if (
          gap >= 0 &&
          gap <= WATERFALL_GAP_MS &&
          length[j]! + 1 > length[i]!
        ) {
          length[i] = length[j]! + 1;
          previous[i] = j;
        }
      }
    });
    let end = length.indexOf(Math.max(0, ...length));
    const chain: string[] = [];
    while (end >= 0) {
      const entry = timed[end]!;
      chain.unshift(requestKey(entry));
      end = previous[end]!;
    }
    if (chain.length > best.length) {
      best = chain;
    }
  }
  return best;
}

const severity = (
  value: number,
  thresholds: { medium: number; high: number }
): RequestSuggestionSeverity | null =>
  value >= thresholds.high
    ? 'high'
    : value >= thresholds.medium
      ? 'medium'
      : null;

/** `METHOD url`, plus the operation for GraphQL (the key without its source). */
const label = (request: Pick<RouteMapRequest, 'key'>) =>
  request.key.split(' ').slice(1).join(' ');

const formatKb = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.round(bytes / 1024)} KB`;

const formatMs = (ms: number) =>
  ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`;

const DUPLICATE_FIX = {
  browser:
    'Make it once per page: share one request between the components that need it (a parent fetch, or one cache key in SWR / React Query), or load it on the server.',
  server:
    'Fetch it once per render: wrap the loader in React `cache()`, or pass the result down instead of fetching it again.',
};

const GRAPHQL_FIX = {
  duplicate:
    'Run it once per page: put its fields in the page’s query (or a shared parent’s) and pass them down as fragments, or let a client cache (urql, Apollo) answer the repeat.',
  perItem:
    'Ask for all of them in one operation: the collection’s list query with `where: { id: { in: $ids } }` instead of one query per item.',
  merge:
    'Fetch them in one operation: one GraphQL query can ask for several root fields. Colocate each component’s fields as a fragment and compose them into the page’s query.',
  heavy:
    'Select fewer fields and fewer nested relations (Payload resolves each level), and paginate lists with `limit` and `page`.',
  deep: 'Each nested level is more resolver work and more payload. Stop at the fields the page renders, and load deep, rarely opened parts when they open.',
  unnamed:
    'Name it (`query PageHeader { … }`): logs, caches and this list can then tell it apart from the others.',
  introspection:
    'The page asks the server for its schema at runtime. Generate types and documents at build time (graphql-codegen) and keep introspection for tooling.',
};

const SLOW_FIX = {
  browser:
    'Cache it, or load it on the server and stream it in, so the page doesn’t wait on it in the browser.',
  server:
    'Cache it (`revalidate`, `unstable_cache`), or take it off the render path with `<Suspense>`.',
};

/**
 * Every improvement the recorded run suggests, worst first: failing
 * requests, N+1 series, waterfalls, duplicates, heavy and slow responses.
 * Pure: the same run always gives the same list.
 */
export function suggestRequestImprovements(map: RouteMap): RequestSuggestion[] {
  const suggestions: RequestSuggestion[] = [];

  for (const route of Object.values(map.paths)) {
    const visits = Math.max(route.visits, 1);
    const requests = Object.values(route.requests);
    const add = (
      suggestion: Omit<RequestSuggestion, 'id' | 'path'>,
      about: string
    ) =>
      suggestions.push({
        ...suggestion,
        id: `${suggestion.rule} ${route.path} ${about}`,
        path: route.path,
      });

    for (const request of requests) {
      const status = request.lastStatus;
      const graphql = request.graphql;
      if (
        graphql &&
        graphql.maxErrors > 0 &&
        !(typeof status === 'number' && status >= 400)
      ) {
        add(
          {
            rule: 'failing',
            severity: 'high',
            finding: `${graphql.maxErrors} GraphQL ${graphql.maxErrors === 1 ? 'error' : 'errors'} in a ${status} response`,
            requests: [label(request)],
            fix: 'GraphQL reports errors inside a 200: read `errors` in the response. Fix the resolver or the access rule, or stop asking for the field.',
          },
          `${request.key} errors`
        );
      }
      if (
        status === 'failed' ||
        (typeof status === 'number' && status >= 400)
      ) {
        add(
          {
            rule: 'failing',
            severity: status === 'failed' || status >= 500 ? 'high' : 'medium',
            finding:
              status === 'failed' ? 'the request fails' : `answers ${status}`,
            requests: [label(request)],
            fix: 'Fix the endpoint, or stop calling it from this page.',
          },
          request.key
        );
      }
      if (isFrameworkRequest(request.url)) {
        continue;
      }
      const perItem = graphql
        ? severity(graphql.variants.length, GRAPHQL_PER_ITEM_VARIANTS)
        : null;
      if (perItem) {
        add(
          {
            rule: 'n-plus-one',
            severity: perItem,
            finding: `${graphql!.variants.length}${graphql!.variants.length >= 10 ? '+' : ''} calls, each with different variables`,
            requests: [label(request)],
            fix: GRAPHQL_FIX.perItem,
          },
          request.key
        );
      }
      const perVisit = request.count / visits;
      const duplicate = perItem
        ? null
        : severity(perVisit, DUPLICATE_PER_VISIT);
      if (duplicate) {
        add(
          {
            rule: 'duplicate',
            severity: duplicate,
            finding: `${Number.isInteger(perVisit) ? perVisit : perVisit.toFixed(1)} calls per visit`,
            requests: [label(request)],
            fix: graphql
              ? GRAPHQL_FIX.duplicate
              : DUPLICATE_FIX[request.source],
          },
          request.key
        );
      }
      if (graphql) {
        const deep = severity(graphql.depth, GRAPHQL_DEPTH);
        if (deep) {
          add(
            {
              rule: 'deep',
              severity: deep,
              finding: `selection ${graphql.depth} levels deep`,
              requests: [label(request)],
              fix: GRAPHQL_FIX.deep,
            },
            request.key
          );
        }
        if (graphql.name === null) {
          add(
            {
              rule: 'unnamed',
              severity: 'medium',
              finding: 'anonymous operation',
              requests: [label(request), graphql.excerpt],
              fix: GRAPHQL_FIX.unnamed,
            },
            request.key
          );
        }
        if (graphql.introspection) {
          add(
            {
              rule: 'introspection',
              severity: 'medium',
              finding: 'introspection query at runtime',
              requests: [label(request)],
              fix: GRAPHQL_FIX.introspection,
            },
            request.key
          );
        }
      }
      const heavy =
        request.sizeBytes === null
          ? null
          : severity(request.sizeBytes, HEAVY_BYTES);
      if (heavy) {
        add(
          {
            rule: 'heavy',
            severity: heavy,
            finding: formatKb(request.sizeBytes!),
            requests: [label(request)],
            fix: graphql
              ? GRAPHQL_FIX.heavy
              : 'Ask for less: Payload `select` and a lower `depth`, `limit` with pagination, or a smaller response from the route.',
          },
          request.key
        );
      }
      const slow =
        request.maxDurationMs === null
          ? null
          : severity(request.maxDurationMs, SLOW_MS);
      if (slow) {
        add(
          {
            rule: 'slow',
            severity: slow,
            finding: `up to ${formatMs(request.maxDurationMs!)}`,
            requests: [label(request)],
            fix: SLOW_FIX[request.source],
          },
          request.key
        );
      }
    }

    const series = new Map<string, RouteMapRequest[]>();
    for (const request of requests) {
      if (isFrameworkRequest(request.url) || request.graphql) {
        continue;
      }
      const template = `${request.source} ${request.method} ${urlTemplate(request.url)}`;
      if (template.includes(':id')) {
        series.set(template, [...(series.get(template) ?? []), request]);
      }
    }
    for (const [template, members] of series) {
      const nPlusOne = severity(members.length, N_PLUS_ONE_URLS);
      if (nPlusOne) {
        const [, method, url] = template.split(' ', 3);
        add(
          {
            rule: 'n-plus-one',
            severity: nPlusOne,
            finding: `${members.length} requests, one per item`,
            requests: [`${method} ${url}`],
            fix: 'Fetch them together: one list request (Payload REST `?where[id][in]=…`, or the Local API with `where: { id: { in: ids } }`) instead of one request per item.',
          },
          template
        );
      }
    }

    const queries = requests.filter(
      (request) =>
        request.graphql?.type === 'query' && request.source === 'browser'
    );
    const merge = severity(queries.length, GRAPHQL_MERGE_OPERATIONS);
    if (merge) {
      add(
        {
          rule: 'merge',
          severity: merge,
          finding: `${queries.length} separate GraphQL queries`,
          requests: queries.map(label),
          fix: GRAPHQL_FIX.merge,
        },
        'graphql queries'
      );
    }

    const chain = route.longestChain ?? [];
    const waterfall = severity(chain.length, WATERFALL_LENGTH);
    if (waterfall) {
      add(
        {
          rule: 'waterfall',
          severity: waterfall,
          finding: `${chain.length} requests in a row, each waiting for the last`,
          requests: chain.map((key) => key.split(' ').slice(1).join(' ')),
          fix: 'If they don’t depend on each other, start them together with `Promise.all`. If they do, fetch the chain on the server in one place, or ask one endpoint for all of it.',
        },
        chain.join('|')
      );
    }
  }

  return suggestions.sort(
    (a, b) =>
      (a.severity === b.severity ? 0 : a.severity === 'high' ? -1 : 1) ||
      REQUEST_SUGGESTION_RULES[a.rule].rank -
        REQUEST_SUGGESTION_RULES[b.rule].rank ||
      a.path.localeCompare(b.path)
  );
}
