// Tests for the QA record (tools/qa/qa-record.mjs). Run: node --test tools/qa/qa-record.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  END,
  isQaDoc,
  overallResult,
  qaDocPath,
  readStamp,
  renderSection,
  stampProblem,
  START,
  upsertSection,
} from './qa-record.mjs';

const SHA = 'a'.repeat(40);
const pass = {
  id: 'gate',
  label: 'Gate',
  command: 'pnpm gate',
  code: 0,
  ms: 12_400,
};
const fail = {
  ...pass,
  id: 'docs',
  label: 'Docs',
  command: 'pnpm docs:build',
  code: 1,
};
const section = (results = [pass]) =>
  renderSection({
    commit: SHA,
    ran: '2026-12-29T15:00:00.000Z',
    results,
    node: 'v22.15.1',
  });

test('the record path and which files count as QA records', () => {
  assert.equal(qaDocPath('0.1.0'), 'docs/sessions/v0.1.0-qa.md');
  assert.ok(isQaDoc('docs/sessions/v0.1.0-qa.md'));
  assert.ok(!isQaDoc('docs/sessions/v0.1.0.md'));
  assert.ok(!isQaDoc('packages/devtools-bar/docs/sessions/v0.1.0-qa.md'));
});

test('PASS needs at least one step and every step at exit 0', () => {
  assert.equal(overallResult([pass, pass]), 'PASS');
  assert.equal(overallResult([pass, fail]), 'FAIL');
  assert.equal(overallResult([]), 'FAIL');
});

test('a rendered section reads back as its own stamp', () => {
  const read = readStamp(upsertSection(null, section(), '0.1.0'));
  assert.deepEqual(read, {
    stamp: { commit: SHA, result: 'PASS', ran: '2026-12-29T15:00:00.000Z' },
  });
  assert.match(section([pass, fail]), /\*\*fail\*\* \(exit 1\)/);
  assert.equal(readStamp(section([pass, fail])).stamp.result, 'FAIL');
});

test('a re-run replaces the section and keeps notes around it', () => {
  const first = upsertSection(null, section([fail]), '0.1.0');
  const withNote = `${first}\n## Manual checks\n\nPlayground at 375 px: fine.\n`;
  const second = upsertSection(withNote, section([pass]), '0.1.0');
  assert.equal(second.split(START).length, 2, 'exactly one section');
  assert.match(second, /Playground at 375 px: fine/);
  assert.equal(readStamp(second).stamp.result, 'PASS');
  assert.match(
    upsertSection('# Notes\n', section(), '0.1.0'),
    /^# Notes\n\n<!-- qa:start -->/
  );
});

test('a malformed record is named, not trusted', () => {
  assert.match(readStamp('# nothing').problem, /no tool-written section/);
  assert.match(readStamp(`${START}\n${END}`).problem, /no qa:meta/);
  assert.match(
    readStamp(`${START}\n<!-- qa:meta {nope} -->\n${END}`).problem,
    /not valid JSON/
  );
  const stamp = (meta) =>
    readStamp(`${START}\n<!-- qa:meta ${JSON.stringify(meta)} -->\n${END}`);
  assert.match(
    stamp({ commit: 'abc', result: 'PASS', ran: '2026-12-29' }).problem,
    /full commit SHA/
  );
  assert.match(
    stamp({ commit: SHA, result: 'OK', ran: '2026-12-29' }).problem,
    /result is "OK"/
  );
  assert.match(stamp({ commit: SHA, result: 'PASS' }).problem, /no run time/);
  // A stamp outside the fence is not the tool's.
  assert.match(
    readStamp(`<!-- qa:meta {"commit":"${SHA}"} -->`).problem,
    /no tool-written section/
  );
});

test('the stamp covers the head only when nothing but QA records changed since', () => {
  const stamp = { commit: SHA, result: 'PASS' };
  assert.equal(
    stampProblem({ stamp, isAncestor: true, changedSince: [] }),
    null
  );
  assert.equal(
    stampProblem({
      stamp,
      isAncestor: true,
      changedSince: ['docs/sessions/v0.1.0-qa.md', 'CHANGELOG.md'],
    }),
    null
  );
  assert.match(
    stampProblem({ stamp, isAncestor: true, changedSince: ['package.json'] }),
    /code changed since/
  );
  assert.match(
    stampProblem({ stamp, isAncestor: false, changedSince: [] }),
    /not in this branch's history/
  );
  assert.match(
    stampProblem({
      stamp: { ...stamp, result: 'FAIL' },
      isAncestor: true,
      changedSince: [],
    }),
    /says FAIL/
  );
  assert.match(
    stampProblem({
      stamp,
      isAncestor: true,
      changedSince: ['a.js', 'b.js', 'c.js', 'd.js', 'e.js'],
    }),
    /code changed since \(a\.js, b\.js, c\.js and 2 more\)/
  );
});
