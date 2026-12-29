// Builds dist/ for npm: tsc compiles the TypeScript (keeping each file's
// 'use client'), then the files that are already JavaScript, their
// hand-written declarations and the stylesheets are copied as they are.
import { execFileSync } from 'node:child_process';
import { cpSync, readdirSync, rmSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const dist = join(root, 'dist');

rmSync(dist, { recursive: true, force: true });
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
execFileSync(process.execPath, [tsc, '-p', 'tsconfig.build.json'], {
  cwd: root,
  stdio: 'inherit',
});

const COPY = /(\.js|\.d\.ts|\.css)$/;
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
for (const file of walk(src)) {
  if (COPY.test(file) && !/\.test\./.test(file)) {
    cpSync(file, join(dist, relative(src, file)));
  }
}
console.log('dist/ built');
