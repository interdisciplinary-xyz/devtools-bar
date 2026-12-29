import type { MetadataRoute } from 'next';

/** Feeds the route map's inventory (`/__dev/routes` reads `/sitemap.xml`). */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'http://localhost';
  return [
    '/',
    '/about',
    '/pricing',
    '/blog/hello-world',
    '/blog/stack-presets',
    '/design-system',
    '/test-check',
    '/brand-voice',
    '/demo/requests',
    '/app/channels',
    '/app/settings',
    '/admin',
    '/admin/collections/users',
  ].map((path) => ({ url: `${base}${path}` }));
}
