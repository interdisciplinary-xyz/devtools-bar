import { afterEach, describe, expect, it } from 'vitest';

import {
  countGraphqlErrors,
  graphqlOperationLabel,
  isGraphqlUrl,
  parseGraphqlRequest,
  selectionDepth,
  setGraphqlEndpoints,
} from './graphql-operation';

const url = (path: string) => new URL(path, 'http://localhost:3000');

describe('graphql-operation', () => {
  it('recognises GraphQL endpoints', () => {
    expect(isGraphqlUrl(url('/api/graphql'))).toBe(true);
    expect(isGraphqlUrl(url('/graphql/'))).toBe(true);
    expect(isGraphqlUrl(url('/api/graphql-playground'))).toBe(false);
  });

  it('reads the operation from a JSON body', () => {
    const op = parseGraphqlRequest(
      JSON.stringify({
        query:
          'query PostList($ids: [String]) { Posts(where: { id: { in: $ids } }) { docs { id title } } }',
        variables: { ids: ['a'] },
      }),
      url('/api/graphql')
    );
    expect(op).toMatchObject({
      name: 'PostList',
      type: 'query',
      depth: 3,
      introspection: false,
      batch: 1,
    });
    expect(graphqlOperationLabel(op!)).toBe('query PostList');
  });

  it('prefers operationName and tells anonymous operations apart by hash', () => {
    const doc = 'query A { a } mutation B { b }';
    expect(
      parseGraphqlRequest(
        JSON.stringify({ query: doc, operationName: 'B' }),
        url('/api/graphql')
      )
    ).toMatchObject({
      name: 'B',
      type: 'mutation',
    });
    const anonymous = parseGraphqlRequest(
      JSON.stringify({ query: '{ me { id } }' }),
      url('/api/graphql')
    )!;
    expect(anonymous.name).toBeNull();
    expect(graphqlOperationLabel(anonymous)).toMatch(/^query #[0-9a-z]+$/);
  });

  it('gives different variables different hashes', () => {
    const op = (id: number) =>
      parseGraphqlRequest(
        JSON.stringify({
          query: 'query Post($id: String!) { Post(id: $id) { id } }',
          variables: { id },
        }),
        url('/api/graphql')
      )!;
    expect(op(1).variablesHash).not.toBe(op(2).variablesHash);
    expect(op(1).queryHash).toBe(op(2).queryHash);
  });

  it('reads a GET request, a batch, and introspection', () => {
    expect(
      parseGraphqlRequest(
        null,
        url('/api/graphql?query=query%20Me%7Bme%7Bid%7D%7D')
      )
    ).toMatchObject({ name: 'Me' });
    expect(
      parseGraphqlRequest(
        JSON.stringify([
          { query: 'query A { a }' },
          { query: 'query B { b }' },
        ]),
        url('/api/graphql')
      )
    ).toMatchObject({ name: 'A', batch: 2 });
    expect(
      parseGraphqlRequest(
        JSON.stringify({
          query: 'query IntrospectionQuery { __schema { types { name } } }',
        }),
        url('/api/graphql')
      )
    ).toMatchObject({ introspection: true });
    expect(parseGraphqlRequest('not json', url('/api/graphql'))).toBeNull();
  });

  it('measures selection depth, ignoring argument objects, strings and comments', () => {
    expect(selectionDepth('{ a { b { c } } }')).toBe(3);
    expect(selectionDepth('{ a(where: { x: { y: 1 } }) { b } }')).toBe(2);
    expect(selectionDepth('{ a(s: "{{{") { b } } # {{{')).toBe(2);
  });

  it('counts GraphQL errors in a body or a batch', () => {
    expect(
      countGraphqlErrors(
        '{"data":null,"errors":[{"message":"x"},{"message":"y"}]}'
      )
    ).toBe(2);
    expect(
      countGraphqlErrors('[{"data":{}},{"errors":[{"message":"x"}]}]')
    ).toBe(1);
    expect(countGraphqlErrors('{"data":{}}')).toBe(0);
    expect(countGraphqlErrors('<html>')).toBe(0);
  });
});

describe('isGraphqlUrl endpoints', () => {
  afterEach(() => setGraphqlEndpoints(undefined));

  it('matches any path ending in /graphql by default', () => {
    expect(isGraphqlUrl(new URL('http://x/api/graphql'))).toBe(true);
    expect(isGraphqlUrl(new URL('http://x/graphql/'))).toBe(true);
    expect(isGraphqlUrl(new URL('http://x/api/gql'))).toBe(false);
  });

  it('uses configured paths and patterns instead', () => {
    setGraphqlEndpoints(['/api/gql/', /^\/v\d+\/query$/]);
    expect(isGraphqlUrl(new URL('http://x/api/gql'))).toBe(true);
    expect(isGraphqlUrl(new URL('http://x/v2/query'))).toBe(true);
    expect(isGraphqlUrl(new URL('http://x/api/graphql'))).toBe(false);
  });
});
