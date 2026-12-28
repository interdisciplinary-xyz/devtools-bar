#!/usr/bin/env node
/**
 * PreToolUse hook for read-only agents (parity-auditor, prod-leak-gate).
 * Blocks Bash commands that write, install, commit or push. It is a coarse
 * guard against accidents, not a sandbox.
 *
 * Exit 2 + stderr = block, and Claude sees the reason.
 */
let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let cmd = '';
  try {
    cmd = JSON.parse(raw)?.tool_input?.command ?? '';
  } catch {
    process.exit(0);
  }
  const DENY = [
    /(^|[;&|]\s*)(rm|mv|cp|mkdir|touch|chmod|chown|ln|tee|truncate)\s/,
    /\bsed\s+(-[a-zA-Z]*i|--in-place)/,
    /(^|[^2&])>{1,2}\s*[^&\s]/, // output redirection (allows 2>&1, >/dev/null below)
    /\bgit\s+(commit|push|reset|checkout|switch|rebase|merge|stash|clean|tag|branch\s+-[dD]|worktree\s+add|apply|am|cherry-pick)\b/,
    /\b(pnpm|npm|yarn|bun)\s+(i|install|add|remove|rm|up|update|link|publish|version)\b/,
    /\bnpx\s+(?!tsc\b|vitest\b|eslint\b|prettier\s+--check)/,
  ];
  const ALLOW_REDIRECT = /\s>\s*\/dev\/null|2>&1|2>\/dev\/null/g;
  const probe = cmd.replace(ALLOW_REDIRECT, '');
  const hit = DENY.find((re) => re.test(probe));
  if (hit) {
    console.error(
      `Blocked by read-only-bash: this agent is read-only and "${cmd.slice(0, 120)}" looks like a write. ` +
        'Report what should change instead of changing it.'
    );
    process.exit(2);
  }
  process.exit(0);
});
