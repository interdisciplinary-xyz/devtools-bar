/**
 * The QA record: what `pnpm qa --record` writes into docs/sessions/vX.Y.Z-qa.md and what
 * `pnpm qa:check` reads back. Adapted from youdesc's qa:release / qa:check
 * (docs/process/release-manager.md, "Local QA"). No I/O here, so every rule is unit-tested.
 *
 * The section is fenced so a re-run replaces it and leaves hand-written notes alone:
 *
 *   <!-- qa:start -->
 *   ## Local QA run (tool-written)
 *   <!-- qa:meta {"commit":"<full sha>","result":"PASS","ran":"<ISO>"} -->
 *   | Step | Command | Result | Time |
 *   …
 *   <!-- qa:end -->
 *
 * A stamp is self-declared text: the checker proves it is well formed, names an ancestor of the
 * head, says PASS and that no code changed since. It cannot prove the tool wrote it; the review
 * of the PR that commits the record is that control.
 */

export const START = '<!-- qa:start -->';
export const END = '<!-- qa:end -->';
const META = /<!-- qa:meta (\{[^\n]*?\}) -->/;
const SHA = /^[0-9a-f]{40}$/;
const RESULTS = new Set(['PASS', 'FAIL']);

/** @param {string} version e.g. "0.1.0" */
export const qaDocPath = (version) => `docs/sessions/v${version}-qa.md`;

/** A QA record. These never count as a dirty tree, so a run can be repeated before committing. */
export const isQaDoc = (path) =>
  /^docs\/sessions\/v\d+\.\d+\.\d+-qa\.md$/.test(path);

/**
 * Files that may change after a stamp without invalidating it: the QA records, and CHANGELOG.md,
 * which `pnpm release` writes from commit messages on main after QA ran on the release head.
 */
export const mayChangeAfterStamp = (path) =>
  isQaDoc(path) || path === 'CHANGELOG.md';

/**
 * @typedef {{ id: string, label: string, command: string, code: number, ms: number }} StepResult
 * @param {StepResult[]} results
 */
export const overallResult = (results) =>
  results.length > 0 && results.every((r) => r.code === 0) ? 'PASS' : 'FAIL';

const seconds = (ms) => `${Math.round(ms / 1000)} s`;

/**
 * @param {{ commit: string, ran: string, results: StepResult[], node: string }} run
 * @returns {string} the fenced section, START … END
 */
export function renderSection({ commit, ran, results, node }) {
  const result = overallResult(results);
  const rows = results.map(
    (r) =>
      `| ${r.label} | \`${r.command}\` | ${r.code === 0 ? 'pass' : `**fail** (exit ${r.code})`} | ${seconds(r.ms)} |`
  );
  return [
    START,
    '## Local QA run (tool-written)',
    '',
    `<!-- qa:meta ${JSON.stringify({ commit, result, ran })} -->`,
    '',
    `**${result}** on \`${commit}\`, ${ran}, Node ${node}. Written by \`pnpm qa --record\`; do not edit by hand.`,
    '',
    '| Step | Command | Result | Time |',
    '| --- | --- | --- | --- |',
    ...rows,
    END,
  ].join('\n');
}

/**
 * Put `section` into `doc`, replacing an earlier run. A new doc gets a heading.
 * @param {string | null} doc
 * @param {string} section
 * @param {string} version
 */
export function upsertSection(doc, section, version) {
  if (!doc) {
    return `# v${version} QA\n\nThe QA record for v${version}. The section below is rewritten by every \`pnpm qa --record\`; notes outside it are kept.\n\n${section}\n`;
  }
  const start = doc.indexOf(START);
  const end = doc.indexOf(END);
  if (start === -1 || end < start) return `${doc.trimEnd()}\n\n${section}\n`;
  return doc.slice(0, start) + section + doc.slice(end + END.length);
}

/**
 * @param {string} doc
 * @returns {{ stamp: { commit: string, result: string, ran: string } } | { problem: string }}
 */
export function readStamp(doc) {
  const start = doc.indexOf(START);
  const end = doc.indexOf(END);
  if (start === -1 || end < start)
    return { problem: 'the QA record has no tool-written section' };
  const match = META.exec(doc.slice(start, end));
  if (!match) return { problem: 'the QA section has no qa:meta stamp' };
  let stamp;
  try {
    stamp = JSON.parse(match[1]);
  } catch {
    return { problem: 'the qa:meta stamp is not valid JSON' };
  }
  if (!SHA.test(stamp?.commit ?? ''))
    return { problem: 'the stamp has no full commit SHA' };
  if (!RESULTS.has(stamp.result))
    return { problem: `the stamp's result is "${stamp.result}"` };
  if (Number.isNaN(Date.parse(stamp.ran ?? '')))
    return { problem: 'the stamp has no run time' };
  return { stamp };
}

/**
 * Why the stamp does not cover the head, or null when it does.
 * @param {{ stamp: { commit: string, result: string }, isAncestor: boolean, changedSince: string[] }} input
 *   changedSince: `git diff --name-only --no-renames <stamp> <head>`
 */
export function stampProblem({ stamp, isAncestor, changedSince }) {
  const short = stamp.commit.slice(0, 7);
  if (!isAncestor)
    return `the QA run was on ${short}, which is not in this branch's history`;
  if (stamp.result !== 'PASS')
    return `the QA run on ${short} says ${stamp.result}`;
  const code = changedSince.filter((path) => !mayChangeAfterStamp(path));
  if (code.length > 0) {
    const list =
      code.slice(0, 3).join(', ') +
      (code.length > 3 ? ` and ${code.length - 3} more` : '');
    return `results are for ${short}; code changed since (${list}). Re-run pnpm qa --record`;
  }
  return null;
}
