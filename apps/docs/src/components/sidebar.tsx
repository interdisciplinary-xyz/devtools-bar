'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { NAV } from '@/lib';

export function Sidebar() {
  const pathname = usePathname();
  const active = (href: string) =>
    pathname === href || pathname === href.replace(/\/$/, '');
  return (
    <nav aria-label='Docs' className='space-y-7 text-sm'>
      {NAV.map(({ section, items }) => (
        <div key={section}>
          <p className='text-muted mb-2 font-mono text-[11px] tracking-widest uppercase'>
            {section}
          </p>
          <ul className='space-y-0.5'>
            {items.map(({ title, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active(href) ? 'page' : undefined}
                  className='text-muted aria-[current=page]:bg-panel block rounded-md px-2.5 py-1.5 hover:text-zinc-100 aria-[current=page]:text-zinc-100'
                >
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
