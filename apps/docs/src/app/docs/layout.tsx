import type { ReactNode } from 'react';

import { MobileMenu } from '@/components/mobile-menu';
import { Pager } from '@/components/pager';
import { Sidebar } from '@/components/sidebar';

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className='mx-auto flex max-w-6xl gap-12 px-6'>
      <aside className='sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-56 shrink-0 overflow-y-auto py-10 md:block'>
        <Sidebar />
      </aside>
      <main className='min-w-0 flex-1 py-10'>
        <MobileMenu>
          <Sidebar />
        </MobileMenu>
        <article className='prose prose-invert prose-zinc prose-headings:font-semibold prose-headings:tracking-tight prose-a:text-accent prose-a:no-underline hover:prose-a:underline max-w-3xl'>
          {children}
        </article>
        <div className='max-w-3xl'>
          <Pager />
        </div>
      </main>
    </div>
  );
}
