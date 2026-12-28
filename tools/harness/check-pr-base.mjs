#!/usr/bin/env node
// The `pr-base` GitHub check (.github/workflows/pr-base.yml): fails a pull request whose base
// breaks the branch flow. Reads the branches from the environment, never from the command line,
// so a branch name cannot inject anything. Usage: HEAD_REF=… BASE_REF=… node check-pr-base.mjs
import { prBaseProblem } from './pr-base.mjs';

const head = process.env.HEAD_REF ?? '';
const base = process.env.BASE_REF ?? '';
if (!head || !base) {
  console.error('HEAD_REF and BASE_REF must be set.');
  process.exit(2);
}
const problem = prBaseProblem(head, base);
if (problem) {
  console.error(`::error title=Wrong PR base::${problem}`);
  console.error(`Fix it with: gh pr edit <number> --base <branch>`);
  process.exit(1);
}
console.log(`${head} → ${base}: allowed by the branch flow.`);
