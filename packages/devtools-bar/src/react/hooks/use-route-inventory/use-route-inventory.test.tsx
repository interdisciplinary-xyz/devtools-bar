// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import type { RouteInventoryState } from './use-route-inventory.constants';
import { useRouteInventory } from './use-route-inventory';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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
      reason: "not served — this app doesn't mount @interdisciplinary/devtools-bar/node",
    });
    await act(async () => root.unmount());
    fetchSpy.mockRestore();
  });
});
