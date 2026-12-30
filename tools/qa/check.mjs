#!/usr/bin/env node
/**
 * `pnpm qa:check`: does the QA record (docs/sessions/vX.Y.Z-qa.md) still cover HEAD?
 * Adapted from youdesc's `pnpm qa:check`, which runs there as the `release-qa` GitHub check;
 * here it runs on the maintainer's machine instead.
 *
 * It covers HEAD when the stamp is well formed, says PASS, names an ancestor of HEAD, and nothing
 * but QA records changed since (so committing the record does not invalidate it).
 *
 *   pnpm qa:check            check only
 *   pnpm qa:check --post     also post `local-qa` and `pr-base` on HEAD (it must be pushed)
 *
 * Exit codes: 0 covered, 1 not covered, 2 cannot check.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { git, packageVersion, ROOT, succeeds } from './git.mjs';
import { qaDocPath, readStamp, stampProblem } from './qa-record.mjs';
import { postPrBase, postProblem, postStatus } from './statuses.mjs';

const post = process.argv.includes('--post');
const sha = git('rev-parse', 'HEAD');
const docPath = qaDocPath(packageVersion());

if (post) {
  const problem = postProblem(sha);
  if (problem) {
    console.error(`pnpm qa:check: cannot post the result: ${problem}.`);
    process.exit(2);
  }
}

/** @returns {string | null} */
function problemForHead() {
  const path = resolve(ROOT, docPath);
  if (!existsSync(path))
    return `${docPath} does not exist. Run pnpm qa --record`;
  const read = readStamp(readFileSync(path, 'utf8'));
  if ('problem' in read) return `${docPath}: ${read.problem}`;
  const { stamp } = read;
  // `git diff` cannot compare against a commit this clone does not have.
  if (!succeeds('git', ['cat-file', '-e', `${stamp.commit}^{commit}`])) {
    return `the QA run was on ${stamp.commit.slice(0, 7)}, which this clone does not have`;
  }
  return stampProblem({
    stamp,
    isAncestor: succeeds('git', [
      'merge-base',
      '--is-ancestor',
      stamp.commit,
      sha,
    ]),
    changedSince: git('diff', '--name-only', '--no-renames', stamp.commit, sha)
      .split('\n')
      .filter(Boolean),
  });
}

const problem = problemForHead();
if (problem) console.error(`Not covered: ${problem}.`);
else console.log(`${docPath} covers ${sha.slice(0, 7)}.`);

let prBaseOk = true;
if (post) {
  postStatus(
    sha,
    'local-qa',
    problem ? 'failure' : 'success',
    problem ??
      `${docPath} covers this commit (only QA records changed since the run)`
  );
  git('fetch', '--quiet', 'origin', 'main');
  prBaseOk = postPrBase(sha);
}

process.exit(problem || !prBaseOk ? 1 : 0);
