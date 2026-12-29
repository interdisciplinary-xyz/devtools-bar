'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** The docs nav on phones. Keyed by the path, so it closes after a page is picked. */
export function MobileMenu({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <details key={pathname} className='border-line mb-8 rounded-lg border md:hidden'>
      <summary className='text-muted cursor-pointer px-4 py-2.5 text-sm'>Menu</summary>
      <div className='px-2 pb-4'>{children}</div>
    </details>
  );
}
