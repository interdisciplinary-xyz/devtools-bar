import Link from 'next/link';
import type { ReactNode } from 'react';

import { DevtoolsBarMount } from '@/devtools/mount';

/**
 * The gated app shell with a sidebar (an app's signed-in `/app`).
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
      <DevtoolsBarMount shell='app' />
    </div>
  );
}
