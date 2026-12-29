import Link from 'next/link';

import { REPO } from '@/lib';

import { Wrench } from './wrench';

export function SiteHeader() {
  return (
    <header className='border-line bg-ink/80 sticky top-0 z-20 border-b backdrop-blur'>
      <div className='mx-auto flex h-14 max-w-6xl items-center gap-6 px-6'>
        <Link href='/' className='flex items-center gap-2.5 font-mono text-sm whitespace-nowrap text-zinc-100'>
          <span className='border-line grid size-7 place-items-center rounded-full border bg-black/80'>
            <Wrench className='size-3.5' />
          </span>
          devtools-bar
        </Link>
        <nav className='text-muted ml-auto flex items-center gap-6 text-sm'>
          <Link href='/docs/' className='hover:text-zinc-100'>
            Docs
          </Link>
          <Link href='/docs/quick-start/' className='hidden hover:text-zinc-100 sm:inline'>
            Quick start
          </Link>
          <a href={REPO} className='hover:text-zinc-100'>
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
