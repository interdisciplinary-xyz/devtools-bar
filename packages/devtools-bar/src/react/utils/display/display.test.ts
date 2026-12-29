import { describe, expect, it } from 'vitest';

import { activeBreakpoint, slugify, visibleLinks } from './display';

describe('activeBreakpoint', () => {
  const bp = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 };
  it.each([
    [320, 'xs'],
    [640, 'sm'],
    [767, 'sm'],
    [1024, 'lg'],
    [1600, '2xl'],
  ])('%i → %s', (w, name) => {
    expect(activeBreakpoint(w, bp)).toBe(name);
  });
});

describe('links', () => {
  const links = [
    { label: 'Admin', href: '/admin' },
    { label: 'Emails', href: '/e', devOnly: true },
  ];
  it('keeps devOnly links under next dev only', () => {
    expect(visibleLinks(links, true)).toHaveLength(2);
    expect(visibleLinks(links, false).map((l) => l.label)).toEqual(['Admin']);
  });
  it('slugifies labels for test ids', () => {
    expect(slugify('Design system')).toBe('design-system');
    expect(slugify('API docs!')).toBe('api-docs');
  });
});
