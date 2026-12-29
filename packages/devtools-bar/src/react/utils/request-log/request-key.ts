import { graphqlOperationLabel } from '../graphql-operation/graphql-operation';
import type { RequestLogEntry } from './request-log.constants';

/**
 * What makes two log entries "the same request": source, method and URL,
 * plus the operation for GraphQL, whose operations all share one URL.
 */
export const requestKey = (
  entry: Pick<RequestLogEntry, 'source' | 'method' | 'url' | 'graphql'>
): string =>
  `${entry.source} ${entry.method} ${entry.url}${entry.graphql ? ` ${graphqlOperationLabel(entry.graphql)}` : ''}`;
