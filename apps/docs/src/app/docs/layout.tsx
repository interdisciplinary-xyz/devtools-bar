import type { ReactNode } from 'react';

import { Pager } from '@/components/pager';
import { Sidebar } from '@/components/sidebar';

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className='mx-auto flex max-w-6xl gap-12 px-6'>
      <aside className='sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-56 shrink-0 overflow-y-auto py-10 md:block'>
        <Sidebar />
      </aside>
      <main className='min-w-0 flex-1 py-10'>
        <details className='border-line mb-8 rounded-lg border md:hidden'>
          <summary className='text-muted cursor-pointer px-4 py-2.5 text-sm'>Menu</summary>
          <div className='px-2 pb-4'>
            <Sidebar />
          </div>
        </details>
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
