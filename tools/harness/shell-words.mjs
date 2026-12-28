/**
 * Shell tokenizer for the Claude Code hooks in .claude/hooks/. Extracted verbatim (lines 14-317)
 * from youdesc's tools/harness/hook-rules.mjs (itself ported from City Turfer); only the shell
 * parsing is needed here. Not a real shell: no globbing, no variable expansion.
 */

// ---------------------------------------------------------------------------
// Shell parsing
// ---------------------------------------------------------------------------

/**
 * Split a shell line into simple commands, each a list of words with quotes removed. Understands
 * '…', "…", backslash escapes, $(…) with heredocs inside (a multi-line PR body stays one word),
 * the operators && || ; | & and newlines, subshell parentheses and `{ …; }` groups. Not a full
 * shell: no globbing, no expansion of variables (they stay literal).
 * @returns {string[][]}
 */
export function shellCommands(line) {
  return parseShell(line).commands;
}

/** Words that start a compound command or a group and carry the real command after them. */
const UNWRAP_KEYWORDS = new Set([
  '{',
  '}',
  '!',
  'do',
  'then',
  'else',
  'elif',
  'if',
  'while',
  'until',
]);
/**
 * Commands that run the rest of their words as a command. `values`: their options that take a
 * separate value; `operand`: a positional before the command (`timeout 120 git …`).
 */
const WRAPPERS = {
  command: { values: /^$/ },
  exec: { values: /^-a$/ },
  env: { values: /^-[uCS]$/ },
  sudo: { values: /^-[ugUCDhprt]$/ },
  nohup: { values: /^$/ },
  time: { values: /^-[fo]$/ },
  timeout: { values: /^-[sk]$/, operand: true },
  nice: { values: /^-n$/ },
  xargs: {
    values:
      /^-[nILPdsEa]$|^--(max-args|max-lines|max-procs|delimiter|arg-file|eof|replace)$/,
  },
};

/**
 * Commands plus the redirections between them. `redirects` holds `{ op, target }` for every `>`,
 * `>>`, `&>` or `<` with a file target (`2>&1` has none), including those inside `bash -c '…'`.
 * `assignments` holds every `NAME=value` the line sets (prefix, `env` or `export`). `depths[i]` is
 * how many subshells command i runs in (`( … )`, `bash -c`), so a `cd` there does not outlive it.
 * @returns {{ commands: string[][], redirects: { op: string, target: string }[], assignments: string[], depths: number[] }}
 */
export function parseShell(line) {
  const commands = [];
  const commandDepths = [];
  let depth = 0;
  const redirects = [];
  let redirectOp = '';
  let words = [];
  let word = null;
  let dropNextWord = false; // the target of a redirection (`> file`) is not an argument
  const pendingHeredocs = [];
  const endWord = () => {
    if (word !== null) {
      if (dropNextWord) {
        dropNextWord = false;
        redirects.push({ op: redirectOp, target: word });
      } else {
        words.push(word);
      }
      word = null;
    }
  };
  const endCommand = () => {
    endWord();
    if (words.length) {
      commands.push(words);
      commandDepths.push(depth);
    }
    words = [];
  };
  /** Index just after the `)` closing a `$(` that starts at `from` (the char after `$(`). */
  const skipSubstitution = (from) => {
    let depth = 1;
    let j = from;
    const heredocs = [];
    while (j < line.length && depth > 0) {
      const c = line[j];
      if (c === '\\') {
        j += 2;
        continue;
      }
      if (c === "'") {
        const close = line.indexOf("'", j + 1);
        j = close < 0 ? line.length : close + 1;
        continue;
      }
      if (c === '"') {
        j += 1;
        while (j < line.length && line[j] !== '"') {
          j += line[j] === '\\' ? 2 : 1;
        }
        j += 1;
        continue;
      }
      const here = line.slice(j).match(/^<<-?\s*(['"]?)([\w-]+)\1/);
      if (here) {
        heredocs.push(here[2]);
        j += here[0].length;
        continue;
      }
      if (c === '\n' && heredocs.length) {
        // skip each heredoc body up to its delimiter line
        for (const delim of heredocs.splice(0)) {
          const re = new RegExp(`\\n[ \\t]*${delim}[ \\t]*(?=\\n|$)`, 'g');
          re.lastIndex = j;
          const m = re.exec(line);
          j = m ? m.index + m[0].length : line.length;
        }
        continue;
      }
      if (c === '(') {
        depth += 1;
      } else if (c === ')') {
        depth -= 1;
      }
      j += 1;
    }
    return j;
  };

  let i = 0;
  while (i < line.length) {
    const c = line[i];
    if (c === '\n' && pendingHeredocs.length) {
      // a top-level heredoc body (e.g. `git commit -F- <<EOF`): its text is data, not commands
      endCommand();
      for (const delim of pendingHeredocs.splice(0)) {
        const re = new RegExp(`\\n[ \\t]*${delim}[ \\t]*(?=\\n|$)`, 'g');
        re.lastIndex = i;
        const m = re.exec(line);
        i = m ? m.index + m[0].length : line.length;
      }
      continue;
    }
    if (c === '\\' && i + 1 < line.length) {
      if (line[i + 1] !== '\n') {
        word = (word ?? '') + line[i + 1];
      }
      i += 2;
      continue;
    }
    if (c === "'") {
      const close = line.indexOf("'", i + 1);
      word = (word ?? '') + line.slice(i + 1, close < 0 ? line.length : close);
      i = close < 0 ? line.length : close + 1;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let text = '';
      while (j < line.length && line[j] !== '"') {
        if (line[j] === '\\' && j + 1 < line.length) {
          text += line[j + 1];
          j += 2;
        } else if (line.startsWith('$(', j)) {
          const end = skipSubstitution(j + 2);
          text += line.slice(j, end);
          j = end;
        } else {
          text += line[j];
          j += 1;
        }
      }
      word = (word ?? '') + text;
      i = j + 1;
      continue;
    }
    if (line.startsWith('$(', i)) {
      const end = skipSubstitution(i + 2);
      word = (word ?? '') + line.slice(i, end);
      i = end;
      continue;
    }
    const here =
      word === null && line.slice(i).match(/^<<-?\s*(['"]?)([\w-]+)\1/);
    if (here) {
      pendingHeredocs.push(here[2]);
      i += here[0].length;
      continue;
    }
    const redirect =
      word === null && line.slice(i).match(/^(?:\d*(?:>>?|<)(&\d+|&-)?|&>>?)/);
    if (redirect) {
      dropNextWord = !redirect[1];
      redirectOp = redirect[0];
      i += redirect[0].length;
      continue;
    }
    const op = line.slice(i).match(/^(&&|\|\||[;|&\n()])/);
    if (op) {
      endCommand();
      if (op[0] === '(') {
        depth += 1;
      } else if (op[0] === ')') {
        depth = Math.max(0, depth - 1); // also a `case` pattern's `)`
      }
      i += op[0].length;
      continue;
    }
    if (/\s/.test(c)) {
      endWord();
      i += 1;
      continue;
    }
    if (c === '#' && word === null) {
      // comment to end of line
      const nl = line.indexOf('\n', i);
      i = nl < 0 ? line.length : nl;
      continue;
    }
    word = (word ?? '') + c;
    i += 1;
  }
  endCommand();

  // Unwrap: env assignments, shell keywords (`then git push`), wrappers that run the rest as a
  // command (`command`/`exec`/`env`/`sudo`/`nohup`/`time`/`timeout`/`nice`/`xargs`), `{` groups,
  // and `bash -c '…'` / `eval '…'` (their string is parsed as commands of its own).
  const out = [];
  const depths = [];
  const assignments = [];
  for (const [n, command] of commands.entries()) {
    let w = command;
    if (['export', 'declare', 'typeset', 'readonly'].includes(w[0])) {
      assignments.push(...w.slice(1).filter((x) => /^[A-Za-z_]\w*=/.test(x)));
    }
    for (;;) {
      while (
        w.length &&
        (/^[A-Za-z_]\w*=/.test(w[0]) || UNWRAP_KEYWORDS.has(w[0]))
      ) {
        if (/^[A-Za-z_]\w*=/.test(w[0])) {
          assignments.push(w[0]); // `HUSKY=0 git commit` still matters to the no-verify rule
        }
        w = w.slice(1);
      }
      const wrapperName = w[0]?.replace(/^.*\//, '');
      const wrapper = WRAPPERS[wrapperName];
      if (w.length && wrapper) {
        w = w.slice(1);
        while (w.length && w[0].startsWith('-') && w[0] !== '-') {
          const split =
            wrapperName === 'env' &&
            w[0].match(/^(?:-[iv0]*S|--split-string(?:=|$))(.*)$/);
          if (split) {
            // `env -S 'NAME=v cmd args'`: the string is split into the command; keep its words
            const text = split[1] || (w[1] ?? '');
            const rest = w.slice(split[1] ? 1 : 2);
            w = [...parseShell(text).commands.flat(), ...rest];
            assignments.push(...parseShell(text).assignments);
            break;
          }
          w = w.slice(wrapper.values.test(w[0]) ? 2 : 1); // wrapper options (`env -i`, `nice -n 5`)
        }
        if (wrapper.operand && w.length) {
          w = w.slice(1); // `timeout 120 …`: the duration
        }
        continue;
      }
      break;
    }
    if (!w.length) {
      continue;
    }
    const shell = /^(?:.*\/)?(?:ba|z|da)?sh$/.test(w[0]);
    const cFlag = shell
      ? w.findIndex((x, k) => k > 0 && /^-[a-z]*c[a-z]*$/.test(x))
      : -1;
    const inner =
      cFlag > 0 && w[cFlag + 1] !== undefined
        ? w[cFlag + 1]
        : w[0] === 'eval' && w.length > 1
          ? w.slice(1).join(' ')
          : null;
    if (inner !== null) {
      const parsed = parseShell(inner);
      out.push(...parsed.commands);
      // `bash -c` runs in a child shell; `eval` in this one
      depths.push(
        ...parsed.depths.map((d) => d + commandDepths[n] + (cFlag > 0 ? 1 : 0))
      );
      redirects.push(...parsed.redirects);
      assignments.push(...parsed.assignments);
      continue;
    }
    out.push(w);
    depths.push(commandDepths[n]);
  }
  return { commands: out, redirects, assignments, depths };
}
