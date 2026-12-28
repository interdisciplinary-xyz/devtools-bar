// Tests for the branch-flow rule (tools/harness/pr-base.mjs), the CI check that runs it and the
// Claude Code hook that wires it (.claude/hooks/pr-base.mjs).
// Run: node --test tools/harness/pr-base.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { prBaseProblem } from './pr-base.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ok = (head, base) =>
  assert.equal(prBaseProblem(head, base), null, `${head} → ${base}`);
const wrong = (head, base) =>
  assert.notEqual(prBaseProblem(head, base), null, `${head} → ${base}`);

test('scope goes only into the release of the same version', () => {
  ok('scope/v0.13.0', 'release/v0.13.0');
  wrong('scope/v0.13.0', 'main');
  wrong('scope/v0.13.0', 'release/v0.12.0');
  wrong('scope/v0.13.0', 'scope/v0.12.0');
  assert.match(prBaseProblem('scope/v0.13.0', 'main'), /release\/v0\.13\.0/);
});

test('release and hotfix go only into main', () => {
  ok('release/v0.13.0', 'main');
  wrong('release/v0.13.0', 'scope/v0.13.0');
  ok('hotfix/token-cache', 'main');
  wrong('hotfix/token-cache', 'scope/v0.13.0');
});

test('feature branches go into scope, never main; only fix/ may go into a release', () => {
  for (const head of ['feat/x', 'fix/x', 'chore/x', 'docs/x', 'test/x']) {
    ok(head, 'scope/v0.13.0');
    wrong(head, 'main');
  }
  ok('fix/after-promotion', 'release/v0.13.0');
  wrong('feat/x', 'release/v0.13.0');
});

test('a feature stacked on another feature is allowed', () => {
  ok('feat/app-routes', 'feat/app-shell');
});

const check = (head, base) =>
  spawnSync(process.execPath, ['tools/harness/check-pr-base.mjs'], {
    cwd: ROOT,
    env: { ...process.env, HEAD_REF: head, BASE_REF: base },
    encoding: 'utf8',
  });

test('the CI check fails a wrong base and passes a right one', () => {
  assert.equal(check('scope/v0.13.0', 'main').status, 1);
  assert.match(
    check('scope/v0.13.0', 'main').stderr,
    /::error title=Wrong PR base::/
  );
  assert.equal(check('scope/v0.13.0', 'release/v0.13.0').status, 0);
  assert.equal(check('', 'main').status, 2);
});

const hook = (command) => {
  const out = spawnSync(process.execPath, ['.claude/hooks/pr-base.mjs'], {
    cwd: ROOT,
    input: JSON.stringify({ tool_input: { command }, cwd: ROOT }),
    encoding: 'utf8',
  });
  return out.stdout ? JSON.parse(out.stdout).hookSpecificOutput : null;
};

test('the hook denies gh pr create from scope into main', () => {
  const denied = hook(
    'gh pr create --head scope/v0.13.0 --base main --title "youdesc - scope/v0.13.0" --body x'
  );
  assert.equal(denied?.permissionDecision, 'deny');
  assert.match(denied.permissionDecisionReason, /release\/v0\.13\.0/);
  assert.equal(
    hook('gh pr create -H scope/v0.13.0 -B release/v0.13.0 --title t --body x'),
    null
  );
  assert.equal(
    hook('cd x && gh pr create --head=feat/a --base=main')?.permissionDecision,
    'deny'
  );
});

test('the hook ignores everything that is not gh pr create or edit --base', () => {
  assert.equal(hook('ls -la'), null);
  assert.equal(hook('gh pr view 79 --json baseRefName'), null);
  assert.equal(hook('gh pr edit 79 --title "youdesc - scope/v0.13.0"'), null);
});
