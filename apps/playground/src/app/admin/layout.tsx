import { payloadDevtoolsLinks } from '@interdisciplinary/devtools-bar/payload';
import { DevtoolsBarAdmin } from '@interdisciplinary/devtools-bar/payload/admin';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { PAYLOAD_CONFIG } from '@/devtools/profiles';
import { readPlaygroundState } from '@/devtools/state';

/**
 * A stand-in for Payload's `/admin`, which renders its own `<html>` and
 * chrome, so no site layout reaches it. A real app mounts the bar there with
 * `devtoolsBarPlugin`, which adds `DevtoolsBarAdmin` to
 * `admin.components.header`; here it is mounted by hand with a fake config,
 * and the current preset's options.
 */
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { profileId, profile } = await readPlaygroundState();
  // DevtoolsBarAdmin adds the Payload links (Admin, GraphQL) itself.
  const payloadHrefs = new Set(
    payloadDevtoolsLinks(PAYLOAD_CONFIG).map((l) => l.href)
  );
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
      <DevtoolsBarAdmin
        payload={{ config: PAYLOAD_CONFIG }}
        devtools={{
          appId: profileId,
          links: profile.links.filter((l) => !payloadHrefs.has(l.href)),
          storagePrefix: profile.storagePrefix,
          features: profile.features,
          gate: {
            ...profile.gate,
            isTest: process.env.PLAYGROUND_TEST === '1',
          },
        }}
      />
    </div>
  );
}
