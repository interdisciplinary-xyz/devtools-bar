import { describe, expect, it } from 'vitest';

import devtoolsBarPlugin from './tailwind.js';

const run = (theme: Record<string, unknown>) => {
  const added: object[] = [];
  devtoolsBarPlugin.handler({
    addBase: (styles) => added.push(styles),
    theme: (path) => theme[path],
  });
  return added;
};

describe('tailwind v3 plugin', () => {
  it('maps the mono font and devtools colours to the bar variables', () => {
    expect(
      run({
        'fontFamily.mono': ['JetBrains Mono', 'monospace'],
        'colors.devtools.accent': '#a78bfa',
      })
    ).toEqual([
      {
        '[data-devtools-bar]': {
          '--dtb-font': 'JetBrains Mono, monospace',
          '--dtb-accent': '#a78bfa',
        },
      },
    ]);
  });

  it('adds nothing when the theme defines none of them', () => {
    expect(run({})).toEqual([]);
  });
});
