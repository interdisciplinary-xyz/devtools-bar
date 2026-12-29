export type GraphqlOperationType = 'query' | 'mutation' | 'subscription';

/** What the request log keeps of one GraphQL operation (dev only). */
export type GraphqlOperation = {
  /** `operationName`, else the document's own name; `null` = anonymous. */
  name: string | null;
  type: GraphqlOperationType;
  /** Deepest selection-set nesting (argument objects don't count). */
  depth: number;
  /** Asks for `__schema` or `__type(…)`. */
  introspection: boolean;
  /** A short hash of the variables: different values, different hash. */
  variablesHash: string;
  /** A short hash of the query text, to tell anonymous operations apart. */
  queryHash: string;
  /** The start of the query, to find an anonymous operation in the code. */
  excerpt: string;
  /** Operations in the request: more than 1 for a batched request. */
  batch: number;
};

export const GRAPHQL_EXCERPT_LENGTH = 120;
