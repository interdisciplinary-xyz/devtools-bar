// @vitest-environment happy-dom
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { getRequestLogSnapshot, installRequestLog } from './request-log';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('the request log on GraphQL requests', () => {
  const realFetch = window.fetch;

  beforeAll(() => {
    (
      globalThis as { happyDOM?: { setURL(url: string): void } }
    ).happyDOM?.setURL('http://localhost/blog');
    window.fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ data: null, errors: [{ message: 'Forbidden' }] }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }
        )
    ) as typeof window.fetch;
    vi.stubEnv('NODE_ENV', 'development');
    installRequestLog();
  });

  afterAll(() => {
    window.fetch = realFetch;
    vi.unstubAllEnvs();
  });

  it('records the operation, the GraphQL errors of a 200, and settles only once measured', async () => {
    const response = window.fetch('/api/graphql', {
      method: 'POST',
      body: JSON.stringify({
        query: 'query Posts { Posts { docs { id } } }',
        variables: { page: 1 },
      }),
    });
    await response;
    const entry = () =>
      getRequestLogSnapshot().find((e) => e.url === '/api/graphql');
    expect(entry()).toMatchObject({
      status: 200,
      graphql: { name: 'Posts', type: 'query', depth: 3 },
    });
    await flush();
    expect(entry()).toMatchObject({ graphqlErrors: 1, measuring: false });
    expect(entry()!.sizeBytes).toBeGreaterThan(0);
  });
});
