import Link from 'next/link';
import type { ReactNode } from 'react';

import { DevtoolsBarMount } from '@/devtools/mount';

const NAV = [
  ['/', 'Home'],
  ['/about', 'About'],
  ['/pricing', 'Pricing'],
  ['/blog/hello-world', 'Blog'],
  ['/demo/requests', 'Request demo'],
  ['/app/channels', 'App shell →'],
] as const;

/** The public-site shell (an app's `(public)` or `[locale]` route group). */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className='pg-header'>
        <Link href='/' className='pg-logo'>
          devtools-bar <span>playground</span>
        </Link>
        <nav aria-label='Site'>
          {NAV.map(([href, label]) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className='pg-main'>{children}</main>
      <DevtoolsBarMount shell='site' />
    </>
  );
}
