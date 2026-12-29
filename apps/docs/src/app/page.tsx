import Link from 'next/link';

import { Wrench } from '@/components/wrench';
import { asset, REPO } from '@/lib';

const STACK = ['Next.js', 'Payload CMS', 'TypeScript', 'React', 'Tailwind CSS', 'GraphQL'];

const FEATURES = [
  {
    tag: 'route map',
    title: 'Every route, visited for you',
    body: 'Reads your sitemap (and every page.tsx with the node half), then plays through the routes one by one and records what each requested.',
  },
  {
    tag: 'suggestions',
    title: 'What to fix, worst first',
    body: 'Failing, N+1, waterfall, duplicate, heavy and slow requests, each with the route, the request and the fix.',
  },
  {
    tag: 'graphql',
    title: 'Understands GraphQL',
    body: 'Records each operation’s name, type and depth. Flags errors inside a 200, per-item queries, merges, deep selections and introspection.',
  },
  {
    tag: 'gate',
    title: 'Never shipped to a user',
    body: 'One fail-closed server gate decides every render. Production builds hide it, and a bundle check proves it stayed in an on-demand chunk.',
  },
  {
    tag: 'panel',
    title: 'Your links, switches and slots',
    body: 'Jump to /admin or the design system, flip feature switches, see the breakpoint, the path and the signed-in user.',
  },
  {
    tag: 'stack',
    title: 'One package for the stack',
    body: 'A Next gate component, a Payload plugin for /admin, a Tailwind theme mapping and GraphQL-aware suggestions. TypeScript, with its own scoped CSS.',
  },
];

export default function Home() {
  return (
    <main>
      <section className='relative overflow-hidden'>
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 [background-image:linear-gradient(var(--color-line)_1px,transparent_1px),linear-gradient(90deg,var(--color-line)_1px,transparent_1px)] [background-size:56px_56px] opacity-40 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]'
        />
        <div className='relative mx-auto grid max-w-6xl items-center gap-14 px-6 pt-20 pb-24 lg:grid-cols-[1fr_1.05fr]'>
          <div>
            <p className='text-accent font-mono text-xs tracking-widest uppercase'>
              @interdisciplinary/devtools-bar · v0.1
            </p>
            <h1 className='mt-5 text-4xl leading-[1.08] font-semibold tracking-tight text-zinc-50 sm:text-5xl'>
              Developer tools for Next.js + Payload, in one floating launcher.
            </h1>
            <p className='text-muted mt-6 max-w-xl text-lg leading-relaxed'>
              Links, switches, a route map that visits every page for you, and suggestions for the
              requests each one makes. It sits beside Next’s own badge, takes no room, and never
              renders for a real user.
            </p>
            <div className='mt-9 flex flex-wrap gap-3'>
              <Link
                href='/docs/quick-start/'
                className='bg-accent rounded-full px-5 py-2.5 text-sm font-medium text-black hover:brightness-110'
              >
                Get started
              </Link>
              <a
                href={REPO}
                className='border-line rounded-full border px-5 py-2.5 text-sm text-zinc-200 hover:bg-white/5'
              >
                View on GitHub
              </a>
            </div>
            <pre className='border-line bg-panel mt-9 inline-block rounded-lg border px-4 py-2.5 font-mono text-[13px] text-zinc-300'>
              <span className='text-muted select-none'>$ </span>pnpm add @interdisciplinary/devtools-bar
            </pre>
            <p className='text-muted mt-3 font-mono text-xs'>
              On npm from v0.1.0; until the tag, install a packed tarball.{' '}
              <Link href='/docs/quick-start/' className='text-accent hover:underline'>
                How
              </Link>
            </p>
            <ul className='mt-8 flex flex-wrap gap-2 font-mono text-[11px] tracking-wide text-zinc-400'>
              {STACK.map((name) => (
                <li key={name} className='border-line rounded-full border px-3 py-1'>
                  {name}
                </li>
              ))}
            </ul>
          </div>
          <div className='relative'>
            {/* eslint-disable-next-line @next/next/no-img-element -- static export */}
            <img
              src={asset('/images/after-suggestions.png')}
              alt='The API requests page on the Suggestions tab: failing, heavy and N+1 requests, each with the route, the request and the fix'
              className='border-line w-full rounded-2xl border shadow-2xl shadow-black/60'
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- static export */}
            <img
              src={asset('/images/after-menu.png')}
              alt='The panel menu: readouts, links, slots and rows into Switches and API requests'
              className='border-line absolute -bottom-10 -left-8 hidden w-[44%] rounded-2xl border shadow-2xl shadow-black/70 sm:block'
            />
          </div>
        </div>
      </section>

      <section className='border-line border-t'>
        <div className='mx-auto grid max-w-6xl gap-px overflow-hidden px-6 py-20 sm:grid-cols-2 lg:grid-cols-3'>
          {FEATURES.map((f) => (
            <div key={f.tag} className='p-6'>
              <p className='text-accent font-mono text-[11px] tracking-widest uppercase'>{f.tag}</p>
              <h2 className='mt-3 text-lg font-medium text-zinc-100'>{f.title}</h2>
              <p className='text-muted mt-2 text-sm leading-relaxed'>{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className='border-line border-t'>
        <div className='mx-auto max-w-6xl px-6 py-20'>
          <h2 className='text-2xl font-semibold tracking-tight text-zinc-50'>
            From a bar along the bottom to a 36px launcher
          </h2>
          <p className='text-muted mt-3 max-w-2xl'>
            The first version was a two-row strip every page had to make room for. Now it is a
            launcher the size and shape of Next’s dev indicator, in whichever corner you drag it to.
          </p>
          <div className='mt-10 grid gap-6 md:grid-cols-2'>
            {[
              ['before-desktop.png', 'Before', 'A two-row bar along the bottom of the page'],
              ['after-desktop.png', 'After', 'A launcher in the corner, beside Next’s badge'],
            ].map(([src, label, alt]) => (
              <figure key={src}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export */}
                <img
                  src={asset(`/images/${src}`)}
                  alt={alt}
                  className='border-line rounded-xl border'
                />
                <figcaption className='text-muted mt-3 font-mono text-xs'>{label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <footer className='border-line text-muted border-t'>
        <div className='mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-8 text-sm'>
          <span className='flex items-center gap-2'>
            <Wrench className='size-3.5' /> devtools-bar
          </span>
          <span>MIT licensed · © 2026 Interdisciplinary sp. z o.o.</span>
          <a href={REPO} className='ml-auto hover:text-zinc-100'>
            GitHub
          </a>
        </div>
      </footer>
    </main>
  );
}
