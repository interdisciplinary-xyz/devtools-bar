export const REPO = 'https://github.com/interdisciplinary-xyz/devtools-bar';

/** Static files under `public/`, behind the GitHub Pages base path. */
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${path}`;

export type NavItem = { title: string; href: string };

export const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: 'Start',
    items: [
      { title: 'Introduction', href: '/docs/' },
      { title: 'Quick start', href: '/docs/quick-start/' },
    ],
  },
  {
    section: 'Guide',
    items: [
      { title: 'The panel', href: '/docs/panel/' },
      { title: 'Route map and suggestions', href: '/docs/requests/' },
      { title: 'Stack integrations', href: '/docs/integrations/' },
      { title: 'Configuration', href: '/docs/configuration/' },
      { title: 'Never visible to a user', href: '/docs/safety/' },
    ],
  },
  {
    section: 'Reference',
    items: [
      { title: 'Entry points', href: '/docs/entry-points/' },
      { title: 'Contributing', href: '/docs/contributing/' },
    ],
  },
];
