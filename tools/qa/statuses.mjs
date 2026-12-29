/**
 * Report local QA to GitHub as commit statuses, so a pull request shows a green or red check
 * without spending GitHub Actions minutes: a status is an API record on a commit, not a job.
 *
 *   local-qa  the QA steps' result for exactly this commit (`pnpm qa`), or a QA record that
 *             still covers it (`pnpm qa:check`)
 *   pr-base   the branch-flow rule (tools/harness/pr-base.mjs) for every open PR with this head;
 *             a PR into main must also contain origin/main
 *
 * GitHub accepts a status only for a commit it has, so the head must be pushed first.
 */
import { prBaseProblem } from '../harness/pr-base.mjs';
import { git, run, succeeds } from './git.mjs';

/** GitHub cuts a status description at 140 characters. */
const describe = (text) =>
  text.length > 140 ? `${text.slice(0, 139)}…` : text;

/** Why statuses cannot be posted for `sha`, or null. */
export function postProblem(sha) {
  if (!succeeds('gh', ['auth', 'status']))
    return 'gh is not signed in (run gh auth login)';
  const remote = git('branch', '-r', '--contains', sha);
  if (!remote)
    return `${sha.slice(0, 7)} is not on GitHub yet: push the branch, then re-run`;
  return null;
}

const repo = () =>
  run('gh', [
    'repo',
    'view',
    '--json',
    'nameWithOwner',
    '-q',
    '.nameWithOwner',
  ]);

/**
 * @param {string} sha
 * @param {'local-qa' | 'pr-base'} context
 * @param {'success' | 'failure'} state
 * @param {string} description
 */
export function postStatus(sha, context, state, description) {
  run('gh', [
    'api',
    '--method',
    'POST',
    `repos/${repo()}/statuses/${sha}`,
    '-f',
    `state=${state}`,
    '-f',
    `context=${context}`,
    '-f',
    `description=${describe(description)}`,
  ]);
  console.log(`  posted ${context}: ${state} on ${sha.slice(0, 7)}`);
}

/** Open PRs whose head is `sha`. */
function openPullsAt(sha) {
  const pulls = JSON.parse(
    run('gh', [
      'pr',
      'list',
      '--state',
      'open',
      '--json',
      'number,headRefName,baseRefName,headRefOid',
    ])
  );
  return pulls.filter((pull) => pull.headRefOid === sha);
}

/** Post `pr-base` for every open PR at `sha`. Returns false when one breaks the flow. */
export function postPrBase(sha) {
  const pulls = openPullsAt(sha);
  if (pulls.length === 0) {
    console.log('  no open PR has this commit as its head; pr-base not posted');
    return true;
  }
  const problems = pulls.flatMap((pull) => {
    const problem = prBaseProblem(pull.headRefName, pull.baseRefName);
    if (problem) return [`#${pull.number}: ${problem}`];
    if (
      pull.baseRefName === 'main' &&
      !succeeds('git', ['merge-base', '--is-ancestor', 'origin/main', sha])
    ) {
      return [
        `#${pull.number}: merge main into ${pull.headRefName} first, then re-run QA`,
      ];
    }
    return [];
  });
  const names = pulls
    .map((pull) => `${pull.headRefName} → ${pull.baseRefName}`)
    .join(', ');
  if (problems.length) {
    problems.forEach((problem) => console.error(`  ${problem}`));
    postStatus(sha, 'pr-base', 'failure', problems.join(' '));
    return false;
  }
  postStatus(sha, 'pr-base', 'success', `${names}: allowed by the branch flow`);
  return true;
}
