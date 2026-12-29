/** What a suggestion is about, in the order the list ranks equal severities. */
export type RequestSuggestionRule =
  | 'failing'
  | 'n-plus-one'
  | 'merge'
  | 'waterfall'
  | 'duplicate'
  | 'heavy'
  | 'deep'
  | 'slow'
  | 'unnamed'
  | 'introspection';

export type RequestSuggestionSeverity = 'high' | 'medium';

export type RequestSuggestion = {
  /** Stable across renders: rule + route + what it is about. */
  id: string;
  rule: RequestSuggestionRule;
  severity: RequestSuggestionSeverity;
  /** The route whose visits made the requests. */
  path: string;
  /** What was measured, e.g. `3 calls per visit`, `612 KB`. */
  finding: string;
  /** The requests concerned, as `METHOD url` (a template for N+1). */
  requests: string[];
  /** What to change. */
  fix: string;
};

export const REQUEST_SUGGESTION_RULES: Record<
  RequestSuggestionRule,
  { label: string; rank: number }
> = {
  failing: { label: 'Failing', rank: 0 },
  'n-plus-one': { label: 'N+1', rank: 1 },
  merge: { label: 'Merge', rank: 2 },
  waterfall: { label: 'Waterfall', rank: 3 },
  duplicate: { label: 'Duplicate', rank: 4 },
  heavy: { label: 'Heavy', rank: 5 },
  deep: { label: 'Deep', rank: 6 },
  slow: { label: 'Slow', rank: 7 },
  unnamed: { label: 'Unnamed', rank: 8 },
  introspection: { label: 'Introspection', rank: 9 },
};

/** Calls of one request per visit before it is a duplicate, and a bad one. */
export const DUPLICATE_PER_VISIT = { medium: 2, high: 4 };
/** Distinct URLs of one template on a route before it is an N+1. */
export const N_PLUS_ONE_URLS = { medium: 3, high: 6 };
/** Requests in one chain, each starting after the last ended. */
export const WATERFALL_LENGTH = { medium: 3, high: 5 };
/** Response size in bytes. */
export const HEAVY_BYTES = { medium: 100 * 1024, high: 500 * 1024 };
/** Slowest response in ms. */
export const SLOW_MS = { medium: 800, high: 2000 };
/** GraphQL: one operation with this many variable sets on a route is per-item. */
export const GRAPHQL_PER_ITEM_VARIANTS = { medium: 3, high: 6 };
/** GraphQL: separate query operations on one route worth merging. */
export const GRAPHQL_MERGE_OPERATIONS = { medium: 3, high: 6 };
/** GraphQL: selection-set nesting. */
export const GRAPHQL_DEPTH = { medium: 6, high: 8 };

/**
 * A request that starts within this many ms after another ends looks like
 * it waited for it (the gap is the code between `await`s).
 */
export const WATERFALL_GAP_MS = 100;

/** Requests per page considered for a chain (the search is quadratic). */
export const WATERFALL_MAX_ENTRIES = 300;
