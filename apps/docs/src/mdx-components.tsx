import type { MDXComponents } from 'mdx/types';
import Link from 'next/link';
import type { ComponentProps } from 'react';

import { asset } from '@/lib';

/** A screenshot from `public/images`, framed like the bar's panel. */
function Shot({ src, alt, width }: { src: string; alt: string; width?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser
    <img
      src={asset(`/images/${src}`)}
      alt={alt}
      width={width}
      className='border-line rounded-xl border shadow-2xl shadow-black/50'
    />
  );
}

/** One or two framed screenshots in a row, with a caption. */
function Figure({ children, caption }: { children: React.ReactNode; caption?: string }) {
  return (
    <figure className='not-prose my-8'>
      <div className='flex flex-wrap items-start gap-4'>{children}</div>
      {caption && <figcaption className='text-muted mt-3 text-sm'>{caption}</figcaption>}
    </figure>
  );
}

/**
 * Markdown links. Internal ones go through `next/link`, which adds the Pages
 * base path (`/devtools-bar`) that a plain `<a href="/docs/…">` would miss.
 */
function MdxLink({ href = '', ...props }: ComponentProps<'a'>) {
  if (href.startsWith('/')) {
    return <Link href={href} {...props} />;
  }
  return <a href={href} {...props} />;
}

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { ...components, a: MdxLink, Shot, Figure };
}
