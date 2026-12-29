'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

import type { DevtoolsBarProps } from './components/devtools-bar/devtools-bar.constants';

/**
 * `@interdisciplinary/devtools-bar/react/lazy`: the bar in a chunk of its
 * own, so a visitor who never sees it never downloads it. A separate entry so importing it doesn't pull the bar into
 * the importing chunk through a barrel.
 *
 * The chunk carries the bar's stylesheet too: no separate CSS import needed.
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
export const DevtoolsBarLazy: ComponentType<DevtoolsBarProps> = dynamic(
  () => import('./lazy-bar').then((m) => m.DevtoolsBar),
  { ssr: false }
);
