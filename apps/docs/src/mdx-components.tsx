import type { MDXComponents } from 'mdx/types';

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

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { ...components, Shot, Figure };
}
