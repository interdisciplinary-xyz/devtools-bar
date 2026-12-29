// Builds dist/ for npm: tsc compiles the TypeScript (keeping each file's
// 'use client'), then the files that are already JavaScript, their
// hand-written declarations and the stylesheets are copied as they are.
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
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
// Node's ESM loader (vitest, scripts, any non-bundler consumer) needs full
// relative specifiers: tsc keeps them as written (`./gate`, `./components/x`).
// Rewrite them to the file that exists: `./gate.js` or `./components/x/index.js`.
const SPECIFIER =
  /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}(?:\/[^'"]*)?|next\/[a-z-]+)\2/g;
const resolveSpecifier = (file, spec) => {
  // next has no exports map, so Node needs the file: next/navigation.js.
  if (/^next\/[a-z-]+$/.test(spec)) {
    return `${spec}.js`;
  }
  if (/\.(js|css|json)$/.test(spec)) {
    return spec;
  }
  if (spec === '.' || spec === '..') {
    return `${spec}/index.js`;
  }
  const base = join(dirname(file), spec);
  if (existsSync(`${base}.js`)) {
    return `${spec}.js`;
  }
  if (existsSync(join(base, 'index.js'))) {
    return `${spec}/index.js`;
  }
  throw new Error(`${relative(root, file)}: cannot resolve ${spec}`);
};
for (const file of walk(dist)) {
  if (!/\.(js|d\.ts)$/.test(file)) {
    continue;
  }
  const text = readFileSync(file, 'utf8');
  // Line by line, skipping comments: doc examples quote app-side imports.
  const next = text
    .split('\n')
    .map((line) =>
      /^\s*(\*|\/\/|\/\*)/.test(line)
        ? line
        : line.replace(
            SPECIFIER,
            (_, lead, quote, spec) =>
              `${lead}${quote}${resolveSpecifier(file, spec)}${quote}`
          )
    )
    .join('\n');
  if (next !== text) {
    writeFileSync(file, next);
  }
}

// Every file the published exports name must exist.
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
for (const [name, target] of Object.entries(pkg.publishConfig.exports)) {
  for (const path of typeof target === 'string'
    ? [target]
    : Object.values(target)) {
    if (!existsSync(join(root, path))) {
      throw new Error(`${name}: ${path} is missing from the build`);
    }
  }
}

// Every JavaScript entry point must load in plain Node, not only in a bundler.
const entries = Object.entries(pkg.publishConfig.exports).filter(
  ([, target]) => typeof target === 'object'
);
for (const [name, target] of entries) {
  try {
    await import(pathToFileURL(join(root, target.default)).href);
  } catch (error) {
    throw new Error(`${name} does not load in Node: ${error.message}`, {
      cause: error,
    });
  }
}
console.log(`dist/ built; ${entries.length} entry points load in Node`);
