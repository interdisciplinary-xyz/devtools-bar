import {
  DEFAULT_GRAPHQL_ENDPOINTS,
  GRAPHQL_EXCERPT_LENGTH,
  type GraphqlEndpoint,
  type GraphqlOperation,
  type GraphqlOperationType,
} from './graphql-operation.constants';

let endpoints: readonly GraphqlEndpoint[] = DEFAULT_GRAPHQL_ENDPOINTS;

/**
 * Which URLs the request log treats as GraphQL. A string matches the path
 * exactly (with or without a trailing slash), a RegExp is tested against the
 * path. `DevtoolsBar` sets it from its `graphql.endpoints` prop.
 */
export function setGraphqlEndpoints(
  next: readonly GraphqlEndpoint[] | undefined
): void {
  endpoints = next && next.length > 0 ? next : DEFAULT_GRAPHQL_ENDPOINTS;
}

/** A GraphQL endpoint: by default Payload's `/api/graphql`, or any path ending in `/graphql`. */
export const isGraphqlUrl = (url: URL): boolean => {
  const path = url.pathname;
  return endpoints.some((endpoint) =>
    typeof endpoint === 'string'
      ? path.replace(/\/$/, '') === endpoint.replace(/\/$/, '')
      : endpoint.test(path)
  );
};

/** djb2, base 36: short, stable, not cryptographic. */
export const shortHash = (text: string): string => {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  }
  return (hash >>> 0).toString(36);
};

/** The query without comments and string contents, so braces and names in them don't count. */
const stripNoise = (query: string) =>
  query
    .replace(/"""[\s\S]*?"""|"(?:\\.|[^"\\])*"/g, '""')
    .replace(/#[^\n]*/g, '');

/** Deepest `{` nesting outside argument lists, so `where: { id: { in } }` adds nothing. */
export const selectionDepth = (query: string): number => {
  let depth = 0;
  let max = 0;
  let parens = 0;
  for (const char of stripNoise(query)) {
    if (char === '(') parens += 1;
    else if (char === ')') parens = Math.max(0, parens - 1);
    else if (parens === 0 && char === '{') max = Math.max(max, ++depth);
    else if (parens === 0 && char === '}') depth = Math.max(0, depth - 1);
  }
  return max;
};

const OPERATION =
  /(?:^|[\s}])(query|mutation|subscription)\b\s*([_A-Za-z][_0-9A-Za-z]*)?/g;

/** The operation `operationName` picks, else the document's first one. */
const describeDocument = (
  query: string,
  operationName: string | null
): { name: string | null; type: GraphqlOperationType } => {
  const clean = stripNoise(query).trim();
  const operations = [...clean.matchAll(OPERATION)].map((match) => ({
    type: match[1] as GraphqlOperationType,
    name: match[2] ?? null,
  }));
  const chosen = operations.find(
    (op) => operationName && op.name === operationName
  );
  if (chosen) return chosen;
  if (clean.startsWith('{')) return { name: operationName, type: 'query' };
  return operations[0]
    ? { type: operations[0].type, name: operationName ?? operations[0].name }
    : { name: operationName, type: 'query' };
};

const describe = (
  payload: { query?: unknown; operationName?: unknown; variables?: unknown },
  batch: number
): GraphqlOperation | null => {
  if (typeof payload.query !== 'string') return null;
  const operationName =
    typeof payload.operationName === 'string' && payload.operationName
      ? payload.operationName
      : null;
  const { name, type } = describeDocument(payload.query, operationName);
  return {
    name,
    type,
    depth: selectionDepth(payload.query),
    introspection: /\b__schema\b|\b__type\s*\(/.test(stripNoise(payload.query)),
    variablesHash: shortHash(JSON.stringify(payload.variables ?? null)),
    queryHash: shortHash(payload.query.replace(/\s+/g, ' ').trim()),
    excerpt: payload.query
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, GRAPHQL_EXCERPT_LENGTH),
    batch,
  };
};

const parseVariables = (raw: string | null) => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return raw;
  }
};

/**
 * The operation a GraphQL request carries: from a JSON body (`{ query,
 * operationName, variables }`, or an array for a batch, described by its
 * first operation), else from a GET's search params. `null` when it carries
 * none (a persisted query, a multipart upload, an unreadable body).
 */
export function parseGraphqlRequest(
  body: string | null,
  url: URL
): GraphqlOperation | null {
  if (body) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (Array.isArray(parsed)) {
        return parsed.length
          ? describe(parsed[0] as object, parsed.length)
          : null;
      }
      return parsed && typeof parsed === 'object' ? describe(parsed, 1) : null;
    } catch {
      return null;
    }
  }
  const query = url.searchParams.get('query');
  return query
    ? describe(
        {
          query,
          operationName: url.searchParams.get('operationName'),
          variables: parseVariables(url.searchParams.get('variables')),
        },
        1
      )
    : null;
}

/** GraphQL `errors` in a response body (summed over a batch); 0 when none or unreadable. */
export function countGraphqlErrors(body: string): number {
  try {
    const parsed: unknown = JSON.parse(body);
    const results = Array.isArray(parsed) ? parsed : [parsed];
    return results.reduce<number>(
      (sum, result) =>
        sum +
        (result &&
        typeof result === 'object' &&
        Array.isArray((result as { errors?: unknown }).errors)
          ? (result as { errors: unknown[] }).errors.length
          : 0),
      0
    );
  } catch {
    return 0;
  }
}

/**
 * What tells this operation apart from the endpoint's other ones: its name,
 * else its query's hash.
 */
export const graphqlOperationLabel = (operation: GraphqlOperation): string =>
  `${operation.type} ${operation.name ?? `#${operation.queryHash}`}`;
