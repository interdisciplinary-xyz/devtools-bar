// Small git / gh helpers for the QA tools. Arguments go to execFileSync as an array, never
// through a shell, so a branch name or path cannot inject anything.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { isQaDoc } from './qa-record.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** @param {string} cmd @param {string[]} args */
export const run = (cmd, args) =>
  execFileSync(cmd, args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

/** @param {string} cmd @param {string[]} args */
export const succeeds = (cmd, args) => {
  try {
    run(cmd, args);
    return true;
  } catch {
    return false;
  }
};

export const git = (...args) => run('git', args);

export const packageVersion = () =>
  JSON.parse(
    readFileSync(resolve(ROOT, 'packages/devtools-bar/package.json'), 'utf8')
  ).version;

/** Uncommitted or untracked (not ignored) files other than QA records: they would be built. */
export const dirtyFiles = () =>
  // Not through run(): its trim() would eat the first line's leading status column.
  execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .split('\n')
    .filter(Boolean)
    .map((line) => line.slice(3))
    .filter((path) => !isQaDoc(path));
