/**
 * The branch flow as one rule: which base a pull request from a given head may target.
 *
 *   feat/… fix/… chore/…  ─PR→  scope/vX.Y.Z  ─PR→  release/vX.Y.Z  ─PR→  main
 *   hotfix/…  ─PR→  main          fix/… after promotion  ─PR→  release/vX.Y.Z
 *
 * Enforced twice from this one function: by the `pr-base` commit status that `pnpm qa` posts on
 * every PR head (tools/qa/statuses.mjs) and by the Claude Code hook .claude/hooks/pr-base.mjs, which
 * stops `gh pr create` / `gh pr edit --base` with a wrong base before the PR exists.
 * See docs/process/release-manager.md, "Hard rules" 1, 2, 7 and 8. No I/O here.
 */

const VERSION = 'v\\d+\\.\\d+\\.\\d+';
const SCOPE = new RegExp(`^scope/(${VERSION})$`);
const RELEASE = new RegExp(`^release/(${VERSION})$`);

/**
 * Why a PR from `head` into `base` breaks the branch flow, or null when it is allowed.
 * Branches outside the flow (a feature stacked on another feature) may target each other.
 * @param {string} head
 * @param {string} base
 * @returns {string | null}
 */
export function prBaseProblem(head, base) {
  const scope = SCOPE.exec(head);
  if (scope) {
    const release = `release/${scope[1]}`;
    return base === release
      ? null
      : `${head} must target ${release}, not ${base}. Scope branches never go straight into main; if ${release} does not exist yet, Michał cuts it from main first.`;
  }
  if (RELEASE.test(head)) {
    return base === 'main' ? null : `${head} must target main, not ${base}.`;
  }
  if (head.startsWith('hotfix/')) {
    return base === 'main' ? null : `${head} must target main, not ${base}.`;
  }
  if (base === 'main') {
    return `Only release/vX.Y.Z and hotfix/* go into main; ${head} must target the current scope/vX.Y.Z.`;
  }
  if (RELEASE.test(base) && !head.startsWith('fix/')) {
    return `Only scope/${RELEASE.exec(base)[1]} and fix/* (fixes after promotion) go into ${base}; ${head} must target the current scope/vX.Y.Z.`;
  }
  return null;
}
