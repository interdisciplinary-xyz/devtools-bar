'use client';

import dynamic from 'next/dynamic';

/**
 * `@interdisciplinary/devtools-bar/react/lazy`: the bar in a chunk of its
 * own, so a visitor who never sees it never downloads it (respect.click's
 * `DevBarLazy`). A separate entry so importing it doesn't pull the bar into
 * the importing chunk through a barrel.
 *
 * `ssr: false` costs nothing: the bar renders nothing until it has mounted.
 *
 * For `dev-only` apps, prefer the stronger form in the host's own client
 * provider, which a production build removes entirely:
 *
 *   const Bar = process.env.NODE_ENV === 'development'
 *     ? dynamic(() => import('./devtools-bar-with-app'), { ssr: false })
 *     : () => null;
 */
export const DevtoolsBarLazy = dynamic(
  () => import('./components/devtools-bar').then((m) => m.DevtoolsBar),
  { ssr: false }
);
