#!/usr/bin/env node
/**
 * `pnpm docs:deploy`: build the documentation site and push it to the `gh-pages` branch, which
 * GitHub Pages serves (Settings → Pages → Source: Deploy from a branch, gh-pages, / (root)).
 * It replaced the GitHub Actions `docs` workflow.
 *
 * The commit is made with git plumbing (a temporary index, write-tree, commit-tree) straight from
 * apps/docs/out, so the working tree, the index and the current branch are never touched, and no
 * commit hook runs on generated files. Each deploy is one commit on top of the last one: the
 * push is a fast-forward, never a force-push.
 *
 *   pnpm docs:deploy             from main only, clean tree
 *   pnpm docs:deploy --dry-run   build and commit locally; push nothing
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { dirtyFiles, git, ROOT, run, succeeds } from '../qa/git.mjs';

const dryRun = process.argv.includes('--dry-run');
const refuse = (why) => {
  console.error(`docs:deploy: ${why}`);
  process.exit(2);
};

if (!dryRun && git('branch', '--show-current') !== 'main')
  refuse('deploy from main only, what the site documents');
if (dirtyFiles().length) refuse('the tree is dirty');

const built = spawnSync('pnpm', ['docs:build'], {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, DOCS_BASE_PATH: '/devtools-bar' },
});
if (built.status !== 0) refuse('the docs build failed');

const out = resolve(ROOT, 'apps/docs/out');
writeFileSync(join(out, '.nojekyll'), ''); // serve _next/ as is

const sha = git('rev-parse', 'HEAD');
const tmp = mkdtempSync(join(tmpdir(), 'devtools-bar-pages-'));
const env = { ...process.env, GIT_INDEX_FILE: join(tmp, 'index') };
const plumbing = (args) =>
  spawnSync('git', args, { cwd: ROOT, env, encoding: 'utf8' }).stdout.trim();

try {
  spawnSync('git', ['--work-tree', out, 'add', '--all', '--force', '.'], {
    cwd: ROOT,
    env,
    stdio: 'inherit',
  });
  const tree = plumbing(['write-tree']);
  if (!tree) refuse('could not write the site tree');

  git('fetch', '--quiet', 'origin');
  const parent = succeeds('git', [
    'rev-parse',
    '--verify',
    '--quiet',
    'origin/gh-pages',
  ])
    ? git('rev-parse', 'origin/gh-pages')
    : null;
  if (parent && run('git', ['rev-parse', `${parent}^{tree}`]) === tree) {
    console.log('docs:deploy: the site is unchanged; nothing to deploy.');
    process.exit(0);
  }
  const commit = run('git', [
    'commit-tree',
    tree,
    ...(parent ? ['-p', parent] : []),
    '-m',
    `docs: deploy the site from ${sha.slice(0, 7)}`,
  ]);
  if (dryRun) {
    console.log(
      `docs:deploy --dry-run: built commit ${commit.slice(0, 7)}; nothing pushed.`
    );
  } else {
    git('push', 'origin', `${commit}:refs/heads/gh-pages`);
    console.log(
      `Deployed ${sha.slice(0, 7)} to gh-pages (${commit.slice(0, 7)}).`
    );
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
