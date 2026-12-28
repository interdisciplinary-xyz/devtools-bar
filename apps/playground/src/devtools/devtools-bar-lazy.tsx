'use client';

import dynamic from 'next/dynamic';

/** The adapter (and with it the whole bar) in its own chunk. */
export const DevtoolsBarLazy = dynamic(
  () => import('./devtools-bar-with-app').then((m) => m.DevtoolsBarWithApp),
  { ssr: false }
);
