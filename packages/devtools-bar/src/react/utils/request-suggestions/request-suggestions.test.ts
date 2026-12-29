import { describe, expect, it } from 'vitest';

import type { RequestLogEntry } from '../request-log';
import type { RouteMap, RouteMapRequest } from '../route-map/route-map.constants';
import { createRouteMap, withLongestChains, withRequests } from '../route-map/route-map.utils';
import {
  longestRequestChain,
  suggestRequestImprovements,
  urlTemplate,
} from './request-suggestions';

const request = (url: string, overrides: Partial<RouteMapRequest> = {}): RouteMapRequest => ({
  key: `browser GET ${url}`,
  source: 'browser',
  method: 'GET',
  url,
  via: null,
  count: 1,
  lastStatus: 200,
  sizeBytes: 1_000,
  maxDurationMs: 50,
  ...overrides,
});

const run = (
  path: string,
  visits: number,
  requests: RouteMapRequest[],
  longestChain?: string[],
): RouteMap => ({
  ...createRouteMap(0),
  paths: {
    [path]: {
      path,
      visits,
      firstSeenAt: 0,
      lastVisitedAt: 0,
      requests: Object.fromEntries(requests.map((r) => [r.key, r])),
      ...(longestChain ? { longestChain } : {}),
    },
  },
});

const entry = (
  id: string,
  url: string,
  startedAt: number,
  durationMs: number,
): RequestLogEntry => ({
  id,
  source: 'browser',
  method: 'GET',
  url,
  page: '/terms',
  via: null,
  status: 200,
  startedAt,
  durationMs,
  sizeBytes: 10,
});

const rules = (map: RouteMap) =>
  suggestRequestImprovements(map).map((s) => `${s.severity} ${s.rule}`);

describe('urlTemplate', () => {
  it('replaces numbers, UUIDs and ObjectIds in the path and the query', () => {
    expect(urlTemplate('/api/posts/12')).toBe('/api/posts/:id');
    expect(urlTemplate('/api/media/65a1f0c2e4b0a1b2c3d4e5f6?depth=0')).toBe(
      '/api/media/:id?depth=0',
    );
    expect(urlTemplate('/api/x?id=3f2b1c9a-0d4e-4b5f-8a6c-7d8e9f0a1b2c&b=1')).toBe(
      '/api/x?b=1&id=:id',
    );
    expect(urlTemplate('/api/posts?postId=7&limit=10')).toBe('/api/posts?limit=10&postId=:id');
    expect(urlTemplate('/api/posts')).toBe('/api/posts');
  });
});

describe('suggestRequestImprovements', () => {
  it('suggests nothing for a page that asks once for small, quick, healthy data', () => {
    expect(suggestRequestImprovements(run('/', 2, [request('/api/a', { count: 2 })]))).toEqual([]);
  });

  it('flags a request made more than once per visit, as the server or the browser', () => {
    const [browser] = suggestRequestImprovements(
      run('/terms', 1, [request('/api/t', { count: 2 })]),
    );
    expect(browser).toMatchObject({
      rule: 'duplicate',
      severity: 'medium',
      path: '/terms',
      finding: '2 calls per visit',
    });
    expect(browser!.fix).toMatch(/share one request/);

    const [server] = suggestRequestImprovements(
      run('/terms', 1, [
        request('/api/t', { source: 'server', key: 'server GET /api/t', count: 4 }),
      ]),
    );
    expect(server).toMatchObject({ rule: 'duplicate', severity: 'high' });
    expect(server!.fix).toMatch(/cache\(\)/);
  });

  it('flags one request per item as N+1, with the URL template', () => {
    const map = run(
      '/blog',
      1,
      [1, 2, 3].map((id) => request(`/api/posts/${id}`)),
    );
    const [suggestion] = suggestRequestImprovements(map);
    expect(suggestion).toMatchObject({
      rule: 'n-plus-one',
      finding: '3 requests, one per item',
      requests: ['GET /api/posts/:id'],
    });
    expect(suggestion!.fix).toMatch(/where\[id\]\[in\]/);
  });

  it('flags failing, heavy and slow responses, worst first', () => {
    const map = run('/', 1, [
      request('/api/big', { sizeBytes: 600 * 1024 }),
      request('/api/slow', { maxDurationMs: 900 }),
      request('/api/gone', { lastStatus: 404 }),
      request('/api/down', { lastStatus: 'failed' }),
    ]);
    expect(rules(map)).toEqual(['high failing', 'high heavy', 'medium failing', 'medium slow']);
  });

  it('flags a recorded waterfall', () => {
    const chain = ['browser GET /api/a', 'browser GET /api/b', 'browser GET /api/c'];
    const [suggestion] = suggestRequestImprovements(run('/', 1, [], chain));
    expect(suggestion).toMatchObject({
      rule: 'waterfall',
      requests: ['GET /api/a', 'GET /api/b', 'GET /api/c'],
    });
    expect(suggestion!.fix).toMatch(/Promise\.all/);
  });

  it('leaves Next’s own requests alone', () => {
    const map = run('/', 1, [
      request('/terms?_rsc=abc', { count: 3 }),
      request('/_next/static/chunks/a.js', { sizeBytes: 900 * 1024 }),
    ]);
    expect(suggestRequestImprovements(map)).toEqual([]);
  });
});

describe('longestRequestChain', () => {
  it('follows requests that start right after the previous one ends', () => {
    const chain = longestRequestChain([
      entry('b1', '/api/a', 0, 100),
      entry('b2', '/api/b', 120, 100),
      entry('b3', '/api/c', 230, 50),
      entry('b4', '/api/parallel', 5, 400),
    ]);
    expect(chain).toEqual(['browser GET /api/a', 'browser GET /api/b', 'browser GET /api/c']);
  });

  it('does not chain requests that overlap or start long after', () => {
    expect(
      longestRequestChain([
        entry('b1', '/api/a', 0, 100),
        entry('b2', '/api/b', 50, 100),
        entry('b3', '/api/c', 2000, 10),
      ]),
    ).toHaveLength(1);
  });

  it('is stored on the route by the route map, keeping the longest seen', () => {
    const entries = [
      entry('b1', '/api/a', 0, 100),
      entry('b2', '/api/b', 110, 100),
      entry('b3', '/api/c', 220, 10),
    ];
    const map = withLongestChains(
      withRequests(createRouteMap(0), entries, new Set(), 0).map,
      entries,
    );
    expect(map.paths['/terms']?.longestChain).toHaveLength(3);
    const shorter = entries.slice(0, 2);
    expect(withLongestChains(map, shorter)).toBe(map);
  });
});
