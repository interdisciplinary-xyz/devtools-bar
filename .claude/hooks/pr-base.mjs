#!/usr/bin/env node
// PreToolUse (Bash), wired project-wide in .claude/settings.json: denies `gh pr create` and
// `gh pr edit --base` when the base breaks the branch flow (tools/harness/pr-base.mjs), so a
// scope branch cannot be opened against main again. The `pr-base` commit status (`pnpm qa`) enforces the same
// rule for PRs made anywhere else. Any other command passes untouched.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import { prBaseProblem } from '../../tools/harness/pr-base.mjs';
import { shellCommands } from '../../tools/harness/shell-words.mjs';

const payload = JSON.parse(readFileSync(0, 'utf8') || '{}');
const line = payload.tool_input?.command ?? '';
if (!/\bgh\b/.test(line) || !/\bpr\b/.test(line)) {
  process.exit(0);
}
const cwd = payload.cwd || process.cwd();

const run = (cmd, args) => {
  try {
    return execFileSync(cmd, args, {
      cwd,
      encoding: 'utf8',
      timeout: 10_000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
};
const git = (...args) => run('git', args);

/** The value of `--name v`, `--name=v` or `-x v`, or undefined. */
const option = (words, long, short) => {
  for (let k = 0; k < words.length; k++) {
    const w = words[k];
    if (w === long || w === short) {
      return words[k + 1];
    }
    if (w.startsWith(`${long}=`)) {
      return w.slice(long.length + 1);
    }
  }
  return undefined;
};

const problems = [];
for (const words of shellCommands(line)) {
  const at = words.indexOf('gh');
  if (at < 0 || words[at + 1] !== 'pr') {
    continue;
  }
  const verb = words[at + 2];
  const rest = words.slice(at + 3);

  if (verb === 'create') {
    const head =
      option(rest, '--head', '-H') || git('branch', '--show-current');
    const base =
      option(rest, '--base', '-B') ||
      git('config', `branch.${head}.gh-merge-base`) ||
      run('gh', [
        'repo',
        'view',
        '--json',
        'defaultBranchRef',
        '-q',
        '.defaultBranchRef.name',
      ]) ||
      'main';
    if (head) {
      const problem = prBaseProblem(head.replace(/^[^:]+:/, ''), base);
      if (problem) {
        problems.push(problem);
      }
    }
  } else if (verb === 'edit') {
    const base = option(rest, '--base', '-B');
    if (!base) {
      continue;
    }
    // The PR argument: the first word that is neither an option nor an option's value.
    let target;
    for (let k = 0; k < rest.length; k++) {
      if (rest[k].startsWith('-')) {
        if (!rest[k].includes('=') && rest[k] !== '--remove-milestone') {
          k += 1;
        }
      } else {
        target = rest[k];
        break;
      }
    }
    const head = target
      ? run('gh', [
          'pr',
          'view',
          target,
          '--json',
          'headRefName',
          '-q',
          '.headRefName',
        ])
      : git('branch', '--show-current');
    if (head) {
      const problem = prBaseProblem(head, base);
      if (problem) {
        problems.push(problem);
      }
    }
  }
}

if (problems.length) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `.claude/hooks/pr-base.mjs (branch flow, docs/process/release-manager.md):\n${problems.join('\n')}`,
      },
    })
  );
}
