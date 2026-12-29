import Link from 'next/link';
import type { ReactNode } from 'react';

import { DevtoolsBarMount } from '@/devtools/mount';

/**
 * A stand-in for Payload's `/admin`, which renders its own `<html>` and
 * chrome, so no site layout reaches it. Real apps mount the bar there via
 * `admin.components` (youdesc `AdminDevBar`, respect.click `DevBarSlot`).
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className='pg-admin'>
      <header className='pg-admin__bar'>
        <strong>CMS</strong>
        <Link href='/admin'>Dashboard</Link>
        <Link href='/admin/collections/users'>Users</Link>
        <Link href='/admin/collections/posts'>Posts</Link>
        <Link href='/'>View site</Link>
      </header>
      <main className='pg-main'>{children}</main>
      <DevtoolsBarMount shell='admin' />
    </div>
  );
}
