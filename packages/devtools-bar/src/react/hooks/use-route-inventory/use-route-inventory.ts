import { useEffect, useState } from 'react';

import { DEV_ROUTES_PATH } from '../../../protocol.js';
import { getDevtoolsBarConfig } from '../../utils/devtools-bar-config';
import { fetchWithTimeout } from '../../utils/fetch-with-timeout';
import { unloggedFetch } from '../../utils/request-log';
import {
  buildRouteInventory,
  parseSitemap,
  type RouteInventoryResponse,
} from '../../utils/route-inventory';
import {
  INVENTORY_TIMEOUT_MS,
  type RouteInventoryState,
} from './use-route-inventory.constants';

// One fetch per document: the inventory only changes when a page.tsx or a
// CMS page is added, and a reload picks that up.
let inventoryPromise: Promise<RouteInventoryState> | null = null;

/** Sitemap index files are followed this deep (index → sitemaps → pages). */
const MAX_SITEMAP_FILES = 50;

/**
 * The browser-side inventory, for apps without the node half: the pages of
 * `/sitemap.xml` (following a sitemap index), and no `page.tsx` patterns.
 * Fetched outside the request log, which is not the app's own traffic.
 */
const loadSitemapPaths = async (): Promise<string[]> => {
  const queue = ['/sitemap.xml'];
  const pages: string[] = [];
  for (let fetched = 0; queue.length > 0 && fetched < MAX_SITEMAP_FILES; fetched += 1) {
    const url = queue.shift()!;
    const response = await fetchWithTimeout(
      url,
      { cache: 'no-store' },
      INVENTORY_TIMEOUT_MS,
      unloggedFetch
    );
    if (!response.ok) {
      throw new Error(`${url} answered ${response.status}`);
    }
    const { index, locs } = parseSitemap(await response.text());
    (index ? queue : pages).push(...locs);
  }
  return pages;
};

const loadFromSitemap = (): Promise<RouteInventoryState> =>
  loadSitemapPaths()
    .then(
      (sitemapPaths): RouteInventoryState => ({
        status: 'ready',
        items: buildRouteInventory(
          { sitemapPaths, filePatterns: [] },
          getDevtoolsBarConfig().localePrefixes
        ),
      })
    )
    .catch((error: unknown): RouteInventoryState => {
      inventoryPromise = null;
      return {
        status: 'unavailable',
        reason: error instanceof Error ? error.message : String(error),
      };
    });

const loadInventory = (): Promise<RouteInventoryState> => {
  if (!getDevtoolsBarConfig().nodeHalf) {
    inventoryPromise ??= loadFromSitemap();
    return inventoryPromise;
  }
  inventoryPromise ??= fetchWithTimeout(
    DEV_ROUTES_PATH,
    { cache: 'no-store' },
    // The dev server may compile /sitemap.xml on first request.
    INVENTORY_TIMEOUT_MS
  )
    .then(async (response): Promise<RouteInventoryState> => {
      if (!response.ok) {
        // 404 = the node half isn't mounted (no custom server.js with
        // `withDevRequestLog`, e.g. plain `next dev`); 500 carries a reason.
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        inventoryPromise = null;
        return {
          status: 'unavailable',
          reason:
            body?.error ??
            (response.status === 404
              ? "not served — this app doesn't mount @interdisciplinary/devtools-bar/node"
              : `HTTP ${response.status}`),
        };
      }
      const body = (await response.json()) as RouteInventoryResponse;
      return {
        status: 'ready',
        items: buildRouteInventory(body, getDevtoolsBarConfig().localePrefixes),
      };
    })
    .catch((error: unknown): RouteInventoryState => {
      inventoryPromise = null;
      return {
        status: 'unavailable',
        reason: error instanceof Error ? error.message : String(error),
      };
    });
  return inventoryPromise;
};

/**
 * Every web route to cover, loaded lazily: from the node half's
 * `/__dev/routes`, or from `/sitemap.xml` in an app without it.
 */
export function useRouteInventory(enabled: boolean): RouteInventoryState {
  const [state, setState] = useState<RouteInventoryState>({
    status: 'loading',
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let active = true;
    void loadInventory().then((next) => {
      if (active) {
        setState(next);
      }
    });
    return () => {
      active = false;
    };
  }, [enabled]);

  return state;
}
