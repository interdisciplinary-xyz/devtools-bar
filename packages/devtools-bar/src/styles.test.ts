import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

/** styles.css as `{ selector, body }` rules (media queries flattened). */
const css = readFileSync(
  new URL('./styles.css', import.meta.url),
  'utf8'
).replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
  ([, selector, body]) => ({
    selector: selector!.trim().replace(/\s+/g, ' '),
    body: body!,
  })
);
/** A selector list split on its top-level commas (not those inside `:where()`). */
const selectors = (rule: { selector: string }) => {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of rule.selector) {
    depth += ch === '(' ? 1 : ch === ')' ? -1 : 0;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  return [...parts, current.trim()];
};
const decl = (body: string, prop: string) =>
  new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`).exec(body)?.[1]?.trim();

describe('styles.css', () => {
  it("never resets or restyles the host's slot content", () => {
    // A bare element reset under the bar also hits the host's slot nodes,
    // and as unlayered CSS it beats Tailwind 4's layered utilities.
    const broad = rules
      .flatMap(selectors)
      .filter((s) => /^\[data-devtools-bar\] (?:\*|:where\()/.test(s));
    expect(broad.length).toBeGreaterThan(0);
    for (const s of broad) {
      expect(s).toContain(':not(:where(.dtb-slots *))');
    }
  });

  it('never gives the slots a scroller (it would clip a drop-up menu)', () => {
    for (const rule of rules.filter((r) => /\.dtb-slots/.test(r.selector))) {
      for (const prop of ['overflow', 'overflow-x', 'overflow-y']) {
        expect([undefined, 'visible']).toContain(decl(rule.body, prop));
      }
    }
  });

  it('declares the --dtb-* defaults at zero specificity, so any host rule wins', () => {
    const defaults = rules.find(
      (r) => r.selector === ':where([data-devtools-bar])'
    );
    expect(defaults && decl(defaults.body, '--dtb-accent')).toBeTruthy();
    const root = rules.find((r) => r.selector === '[data-devtools-bar]')!;
    expect(decl(root.body, '--dtb-accent')).toBeUndefined();
  });

  it('takes no layout: the root is fixed and the old spacer and rows are gone', () => {
    const root = rules.find((r) => r.selector === '[data-devtools-bar]')!;
    expect(decl(root.body, 'position')).toBe('fixed');
    for (const gone of [
      '.dtb-spacer',
      '.dtb-row',
      '--dtb-row-height',
      '--dev-bar-height',
    ]) {
      expect(css).not.toContain(gone);
    }
  });

  it('places the launcher in each of the four corners', () => {
    for (const corner of ["^='top'", "^='bottom'", "$='left'", "$='right'"]) {
      expect(
        rules.some(
          (r) => r.selector === `[data-devtools-bar][data-corner${corner}]`
        )
      ).toBe(true);
    }
  });

  it('--dtb-fg-faint meets 4.5:1 on --dtb-bg (it is used for 10–11px text)', () => {
    const root = rules.find(
      (r) => r.selector === ':where([data-devtools-bar])'
    )!;
    const bg = /^#([0-9a-f]{6})$/i.exec(decl(root.body, '--dtb-bg')!)![1]!;
    const faint = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(
      decl(root.body, '--dtb-fg-faint')!
    )!;
    const bgRgb = [0, 2, 4].map((i) => Number.parseInt(bg.slice(i, i + 2), 16));
    const alpha = Number(faint[4]);
    const mixed = [1, 2, 3].map(
      (i, k) => Number(faint[i]) * alpha + bgRgb[k]! * (1 - alpha)
    );
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const [hi, lo] = [luminance(mixed), luminance(bgRgb)].sort((a, b) => b - a);
    expect((hi! + 0.05) / (lo! + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
