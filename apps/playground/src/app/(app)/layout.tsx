import Link from 'next/link';
import type { ReactNode } from 'react';

import { DevtoolsBarMount } from '@/devtools/mount';

/**
 * The gated app shell with a sidebar (youdesc `/app`). The bar is inset so
 * `dev` lines up with the content edge, not the sidebar (`insetStart`).
 */
export default function AppShellLayout({ children }: { children: ReactNode }) {
  return (
    <div className='pg-app'>
      <aside className='pg-sidebar'>
        <Link href='/' className='pg-logo'>
          ← site
        </Link>
        <Link href='/app/channels'>Channels</Link>
        <Link href='/app/settings'>Settings</Link>
      </aside>
      <main className='pg-main'>{children}</main>
      <DevtoolsBarMount shell='app' insetStart='252px' />
    </div>
  );
}
