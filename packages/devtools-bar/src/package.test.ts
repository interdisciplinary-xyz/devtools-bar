import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const dir = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8')) as {
  exports: Record<string, string>;
  peerDependencies: Record<string, string>;
};

describe('package.json', () => {
  // What a consumer installs: `npm pack` applies `files` the same way.
  const packed = (
    JSON.parse(
      execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
        cwd: dir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
    ) as Array<{ files: Array<{ path: string }> }>
  )[0]!.files.map((f) => f.path);

  it('ships no test files', () => {
    expect(packed.filter((path) => /\.test\./.test(path))).toEqual([]);
  });

  it('ships every export target', () => {
    for (const target of Object.values(pkg.exports)) {
      expect(packed).toContain(target.replace(/^\.\//, ''));
    }
    // protocol.js needs its declarations once it sits in node_modules.
    expect(packed).toContain('src/protocol.d.ts');
  });

  it('declares react-dom as a peer (the bar renders through it)', () => {
    expect(pkg.peerDependencies['react-dom']).toBe('^19.0.0');
  });
});
