import { describe, expect, it } from 'vitest';

import { withDevtoolsBar } from './config.js';

describe('withDevtoolsBar', () => {
  it('adds the package to transpilePackages and keeps the rest', () => {
    const config = withDevtoolsBar({ reactStrictMode: true });
    expect(config).toEqual({
      reactStrictMode: true,
      transpilePackages: ['@interdisciplinary/devtools-bar'],
    });
  });

  it('keeps existing entries and adds the package once', () => {
    const once = withDevtoolsBar({ transpilePackages: ['other'] });
    expect(withDevtoolsBar(once).transpilePackages).toEqual([
      'other',
      '@interdisciplinary/devtools-bar',
    ]);
  });

  it('works without a config', () => {
    expect(withDevtoolsBar().transpilePackages).toEqual([
      '@interdisciplinary/devtools-bar',
    ]);
  });
});
