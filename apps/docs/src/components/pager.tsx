'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { NAV } from '@/lib';

const FLAT = NAV.flatMap((s) => s.items);

/** Previous and next page, in sidebar order. */
export function Pager() {
  const pathname = usePathname().replace(/\/?$/, '/');
  const i = FLAT.findIndex((item) => item.href === pathname);
  if (i < 0) return null;
  const prev = FLAT[i - 1];
  const next = FLAT[i + 1];
  return (
    <div className='border-line mt-16 grid grid-cols-2 gap-4 border-t pt-6 text-sm'>
      {prev ? (
        <Link href={prev.href} className='text-muted hover:text-zinc-100'>
          ← {prev.title}
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={next.href} className='text-muted text-right hover:text-zinc-100'>
          {next.title} →
        </Link>
      )}
    </div>
  );
}
