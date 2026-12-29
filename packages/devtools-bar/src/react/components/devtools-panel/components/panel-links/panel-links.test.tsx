// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clearLinkStatusCache } from '../../../../utils/link-status';
import { PanelLinks } from './panel-links';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe('<PanelLinks>', () => {
  const realFetch = window.fetch;
  afterEach(() => {
    window.fetch = realFetch;
    clearLinkStatusCache();
  });

  it('marks a link whose page answers 404 with an X, and leaves the others alone', async () => {
    window.fetch = vi.fn(
      async (input: RequestInfo | URL) =>
        new Response(null, { status: String(input) === '/gone' ? 404 : 200 })
    ) as typeof fetch;
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(
        <PanelLinks
          links={[
            { href: '/here', label: 'Here' },
            { href: '/gone', label: 'Gone' },
            { href: 'https://example.com/', label: 'Elsewhere', newTab: true },
          ]}
        />
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    const missing = [...container.querySelectorAll('a[data-missing]')];
    expect(missing.map((a) => a.textContent)).toEqual([
      expect.stringContaining('Gone (not found in this app)'),
    ]);
    expect(missing[0]?.getAttribute('title')).toBe(
      'Not found in this app (404)'
    );
    // Another site is never requested.
    expect(window.fetch).toHaveBeenCalledTimes(2);
    await act(async () => root.unmount());
    container.remove();
  });
});
