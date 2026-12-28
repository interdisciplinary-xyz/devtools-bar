import { describe, expect, it } from 'vitest';

import { activeBreakpoint, readFolded, slugify, visibleLinks, writeFolded } from './fold-state';

const memory = (init: Record<string, string> = {}) => {
  const data = new Map(Object.entries(init));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

describe('readFolded / writeFolded', () => {
  it('defaults to open', () => {
    expect(readFolded(memory(), 'k')).toBe(false);
    expect(readFolded(undefined, 'k')).toBe(false);
  });
  it('round-trips', () => {
    const s = memory();
    writeFolded(s, 'k', true);
    expect(readFolded(s, 'k')).toBe(true);
  });
  it.each([
    ['youdesc', 'yt-manager:dev-bar-folded', 'folded'],
    ['respect.click', 'dev-bar', 'folded'],
  ])('migrates %s legacy key once', (_app, key, foldedValue) => {
    const s = memory({ [key]: foldedValue });
    expect(readFolded(s, 'new', [{ key, foldedValue }])).toBe(true);
    expect(s.data.get('new')).toBe('1');
    expect(s.data.has(key)).toBe(false);
  });
  it('legacy "open" migrates to open', () => {
    const s = memory({ old: 'open' });
    expect(readFolded(s, 'new', [{ key: 'old', foldedValue: 'folded' }])).toBe(false);
    expect(s.data.get('new')).toBe('0');
  });
  it('the new key wins over a legacy one', () => {
    const s = memory({ new: '0', old: 'folded' });
    expect(readFolded(s, 'new', [{ key: 'old', foldedValue: 'folded' }])).toBe(false);
  });
  it('survives storage that throws (private mode)', () => {
    const throwing = {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
      removeItem: () => undefined,
    };
    expect(readFolded(throwing, 'k')).toBe(false);
    expect(() => writeFolded(throwing, 'k', true)).not.toThrow();
  });
});

describe('activeBreakpoint', () => {
  const bp = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 };
  it.each([[320, 'xs'], [640, 'sm'], [767, 'sm'], [1024, 'lg'], [1600, '2xl']])('%i → %s', (w, name) => {
    expect(activeBreakpoint(w, bp)).toBe(name);
  });
});

describe('links', () => {
  const links = [{ label: 'Admin', href: '/admin' }, { label: 'Emails', href: '/e', devOnly: true }];
  it('keeps devOnly links under next dev only', () => {
    expect(visibleLinks(links, true)).toHaveLength(2);
    expect(visibleLinks(links, false).map((l) => l.label)).toEqual(['Admin']);
  });
  it('slugifies labels for test ids', () => {
    expect(slugify('Design system')).toBe('design-system');
    expect(slugify('API docs!')).toBe('api-docs');
  });
});
