#!/usr/bin/env node
/**
 * `pnpm qa`: the whole pipeline on this machine, in place of GitHub Actions
 * (docs/process/release-manager.md, "Local QA"). Adapted from youdesc's `pnpm qa:release`.
 *
 *   pnpm qa                  run every step (tools/qa/steps.mjs), then post the `local-qa` and
 *                            `pr-base` commit statuses on HEAD, so the PR shows the result
 *   pnpm qa --record         also write the result into docs/sessions/vX.Y.Z-qa.md (release PRs)
 *   pnpm qa --no-post        run only; post nothing
 *
 * It refuses a dirty tree before running anything: uncommitted files would be built, and the
 * result would then describe a commit that does not contain them. Every step runs even after
 * one fails, so one run lists every failure. Exit codes: 0 PASS, 1 FAIL, 2 refused.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { dirtyFiles, git, packageVersion, ROOT } from './git.mjs';
import {
  overallResult,
  qaDocPath,
  renderSection,
  upsertSection,
} from './qa-record.mjs';
import { postPrBase, postProblem, postStatus } from './statuses.mjs';
import { STEPS } from './steps.mjs';

const args = new Set(process.argv.slice(2));
const unknown = [...args].filter(
  (arg) => !['--record', '--no-post'].includes(arg)
);
if (unknown.length) {
  console.error(
    `Unknown option ${unknown.join(' ')}. Usage: pnpm qa [--record] [--no-post]`
  );
  process.exit(2);
}
const record = args.has('--record');
const post = !args.has('--no-post');

const dirty = dirtyFiles();
if (dirty.length) {
  console.error(
    'pnpm qa: refusing a dirty tree. Commit or remove these first:'
  );
  dirty.slice(0, 10).forEach((path) => console.error(`  ${path}`));
  process.exit(2);
}

const sha = git('rev-parse', 'HEAD');
if (post) {
  const problem = postProblem(sha);
  if (problem) {
    console.error(
      `pnpm qa: cannot post the result: ${problem}. (Or run with --no-post.)`
    );
    process.exit(2);
  }
}

const ran = new Date().toISOString();
console.log(
  `pnpm qa on ${sha.slice(0, 7)} (${git('branch', '--show-current') || 'detached'})\n`
);

const results = STEPS.map((step) => {
  console.log(`\n▶ ${step.label}: ${step.command}`);
  const [cmd, ...cmdArgs] = step.command.split(' ');
  const started = Date.now();
  const { status, error } = spawnSync(cmd, cmdArgs, {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, ...step.env },
  });
  const code = error ? 127 : (status ?? 1);
  return {
    id: step.id,
    label: step.label,
    command: step.command,
    code,
    ms: Date.now() - started,
  };
});

const result = overallResult(results);
console.log(`\n${result} on ${sha}`);
for (const r of results) {
  console.log(
    `  ${r.code === 0 ? 'pass' : 'FAIL'}  ${r.label} (${Math.round(r.ms / 1000)} s)`
  );
}

// A step must not leave the tree dirty (a build that rewrites a tracked file, say): the result
// would then belong to a tree nobody committed.
const after = dirtyFiles();
if (after.length) {
  console.error(
    `\nThe run changed tracked files, so its result covers no commit: ${after.join(', ')}`
  );
  process.exit(2);
}

if (record) {
  const version = packageVersion();
  const path = resolve(ROOT, qaDocPath(version));
  mkdirSync(dirname(path), { recursive: true });
  const doc = existsSync(path) ? readFileSync(path, 'utf8') : null;
  const section = renderSection({
    commit: sha,
    ran,
    results,
    node: process.version,
  });
  writeFileSync(path, upsertSection(doc, section, version));
  console.log(
    `\nWrote ${qaDocPath(version)}. Commit it, push, then run: pnpm qa:check --post`
  );
}

if (post) {
  const failed = results.filter((r) => r.code !== 0).map((r) => r.id);
  postStatus(
    sha,
    'local-qa',
    result === 'PASS' ? 'success' : 'failure',
    result === 'PASS'
      ? `pnpm qa passed all ${results.length} steps on this commit (${ran.slice(0, 16)}Z)`
      : `pnpm qa failed: ${failed.join(', ')}`
  );
  git('fetch', '--quiet', 'origin', 'main');
  if (!postPrBase(sha)) process.exit(1);
}

process.exit(result === 'PASS' ? 0 : 1);
