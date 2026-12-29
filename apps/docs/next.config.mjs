import createMDX from '@next/mdx';

// GitHub Pages serves the site under /devtools-bar; locally it lives at the root.
const basePath = process.env.DOCS_BASE_PATH ?? '';

const withMDX = createMDX({
  options: {
    // Strings, not imports: Turbopack passes the options to its MDX loader.
    remarkPlugins: ['remark-gfm'],
    rehypePlugins: [
      'rehype-slug',
      ['rehype-pretty-code', { theme: 'github-dark-dimmed', keepBackground: false }],
    ],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  pageExtensions: ['ts', 'tsx', 'mdx'],
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default withMDX(nextConfig);
