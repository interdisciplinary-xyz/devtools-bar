// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { configureDevtoolsBar } from '../../utils/devtools-bar-config';
import { useRouteInventory } from './use-route-inventory';
import type { RouteInventoryState } from './use-route-inventory.constants';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe('useRouteInventory', () => {
  it('explains a 404 without assuming the app has a pnpm start:dev script', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('', { status: 404 }));
    let state: RouteInventoryState | undefined;
    const Probe = () => {
      state = useRouteInventory(true);
      return null;
    };
    const root = createRoot(document.createElement('div'));
    await act(async () => root.render(<Probe />));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(state).toEqual({
      status: 'unavailable',
      reason:
        "not served — this app doesn't mount @interdisciplinary/devtools-bar/node",
    });
    await act(async () => root.unmount());
    fetchSpy.mockRestore();
  });

  it('reads /sitemap.xml itself, following an index, when the app has no node half', async () => {
    configureDevtoolsBar({
      storagePrefix: 't_',
      locales: [],
      defaultLocale: '',
      nodeHalf: false,
    });
    const files: Record<string, string> = {
      '/sitemap.xml':
        '<sitemapindex><sitemap><loc>https://example.app/pages.xml</loc></sitemap></sitemapindex>',
      '/pages.xml':
        '<urlset><url><loc>http://localhost:3000/</loc></url><url><loc>http://localhost:3000/pricing</loc></url></urlset>',
    };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(
        async (input) =>
          new Response(files[String(input)] ?? '', { status: 200 })
      );
    let state: RouteInventoryState | undefined;
    const Probe = () => {
      state = useRouteInventory(true);
      return null;
    };
    const root = createRoot(document.createElement('div'));
    try {
      await act(async () => root.render(<Probe />));
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(fetchSpy.mock.calls.map(([url]) => String(url))).toEqual([
        '/sitemap.xml',
        '/pages.xml',
      ]);
      expect(state?.status).toBe('ready');
      expect(
        state?.status === 'ready'
          ? state.items.map((item) => item.key).sort()
          : []
      ).toEqual(['/', '/pricing']);
    } finally {
      await act(async () => root.unmount());
      fetchSpy.mockRestore();
      configureDevtoolsBar({
        storagePrefix: 'dev_',
        locales: [],
        defaultLocale: '',
      });
    }
  });
});
