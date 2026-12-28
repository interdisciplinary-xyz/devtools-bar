#!/usr/bin/env node
/**
 * PreToolUse hook (Bash) for the whole devtools-bar workspace.
 *
 * The three consumer apps are live product repos. From this workspace we may
 * branch and commit in them, but never:
 *   - push to / commit on their main branch (or force-push anywhere),
 *   - touch production secrets or production env toggles.
 *
 * Exit 2 + stderr = block.
 */
import { execSync } from 'node:child_process';

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  const cmd = input?.tool_input?.command ?? '';
  const block = (why) => {
    console.error(`Blocked by guard-consumer-repos: ${why}`);
    process.exit(2);
  };

  if (/\bgit\b[^;&|]*\bpush\b[^;&|]*(--force|-f\b|--force-with-lease)/.test(cmd)) {
    block('force-push is never done from this workspace. Ask the user.');
  }
  if (/\bgit\b[^;&|]*\bpush\b[^;&|]*\b(origin\s+)?(\S*:)?(refs\/heads\/)?(main|master|release\/v[\d.]+)\b/.test(cmd)) {
    block('main and release/* are merged by Michał by hand, never pushed by an agent (docs/process/release-manager.md, Hard rule 3). Push a feature or scope branch and open a PR.');
  }
  if (/STRIPE_LIVE_|APP_ENV=production|VERCEL_ENV=production/.test(cmd)) {
    block('production secrets / env toggles are out of scope for the devtools bar.');
  }
  if (/\bgit\b[^;&|]*\bcommit\b/.test(cmd)) {
    // Resolve the repo the commit would land in: `git -C <dir>` or cwd.
    const dir = cmd.match(/git\s+-C\s+("[^"]+"|'[^']+'|\S+)/)?.[1]?.replace(/^['"]|['"]$/g, '')
      ?? input?.cwd ?? process.cwd();
    try {
      const branch = execSync(`git -C "${dir.replace(/^~/, process.env.HOME)}" branch --show-current`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      const isWorkspace = /devtools-bar\/?$/.test(dir) || dir === process.env.CLAUDE_PROJECT_DIR;
      if (!isWorkspace && (branch === 'main' || branch === 'master')) {
        block(`refusing to commit on ${branch} in a consumer repo (${dir}). Cut feat/<slug> from the current scope/vX.Y.Z first.`);
      }
    } catch {
      /* not a repo / cannot tell: let git itself decide */
    }
  }
  process.exit(0);
});
