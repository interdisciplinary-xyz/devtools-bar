#!/usr/bin/env node
/**
 * `pnpm release:publish`: publish @interdisciplinary/devtools-bar to npm from the maintainer's
 * machine. It replaced the GitHub Actions `publish` workflow (no Actions minutes, no NPM_TOKEN
 * secret: it uses your own `npm login`).
 *
 * It refuses unless all of these hold, so only a tested, tagged release reaches npm:
 *   - HEAD is main, the tree is clean, and main matches origin/main;
 *   - HEAD carries the tag v<version of packages/devtools-bar/package.json>;
 *   - `pnpm qa:check` says the QA record covers HEAD;
 *   - `npm whoami` answers (you are signed in).
 *
 *   pnpm release:publish --dry-run   every check, then `npm publish --dry-run`
 */
import { spawnSync } from 'node:child_process';

import {
  dirtyFiles,
  git,
  packageVersion,
  ROOT,
  run,
  succeeds,
} from '../qa/git.mjs';

const dryRun = process.argv.includes('--dry-run');
const refuse = (why) => {
  console.error(`release:publish: ${why}`);
  process.exit(2);
};

const version = packageVersion();
const tag = `v${version}`;

if (git('branch', '--show-current') !== 'main')
  refuse('publish from main only (git switch main)');
if (dirtyFiles().length) refuse('the tree is dirty');
git('fetch', '--quiet', '--tags', 'origin', 'main');
if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) {
  refuse('main differs from origin/main: pull (or push the tag) first');
}
if (!git('tag', '--points-at', 'HEAD').split('\n').includes(tag)) {
  refuse(
    `HEAD is not tagged ${tag}. The tag comes from pnpm release --release-as ${version}`
  );
}
if (!succeeds('node', ['tools/qa/check.mjs']))
  refuse('pnpm qa:check: the QA record does not cover HEAD');
if (!succeeds('npm', ['whoami'])) refuse('not signed in to npm (npm login)');

console.log(
  `Publishing @interdisciplinary/devtools-bar@${version} as ${run('npm', ['whoami'])}${dryRun ? ' (dry run)' : ''}`
);
const { status } = spawnSync(
  'pnpm',
  [
    '--filter',
    '@interdisciplinary/devtools-bar',
    'publish',
    '--no-git-checks',
    ...(dryRun ? ['--dry-run'] : []),
  ],
  { cwd: ROOT, stdio: 'inherit' }
);
process.exit(status ?? 1);
