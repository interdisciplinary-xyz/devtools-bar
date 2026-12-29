#!/usr/bin/env node
/**
 * Inventory of the dev bar as it exists TODAY in each consumer app.
 *
 * Read-only. Walks every `currentImpl` path from `tools/apps.json`, then
 * pulls out the facts the unified bar has to preserve: links, storage keys,
 * gating mechanism, styling/icon imports, test ids, and where it is mounted.
 *
 *   node tools/inventory.mjs              # markdown table to stdout
 *   node tools/inventory.mjs --json       # machine-readable
 *   node tools/inventory.mjs --app empatalk
 *
 * The regexes are deliberately loose: this is a map for a human/agent, not
 * a parser. Anything it cannot classify is listed under `unclassified`.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { apps } = JSON.parse(readFileSync(join(here, 'apps.json'), 'utf8'));

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const only = args.includes('--app') ? args[args.indexOf('--app') + 1] : null;

const SOURCE = /\.(tsx?|jsx?|mjs|css|scss)$/;
const SKIP = /(node_modules|\.next|\.turbo|dist)/;

function walk(p) {
  if (!existsSync(p)) return [];
  if (statSync(p).isFile()) return [p];
  return readdirSync(p).flatMap((e) => (SKIP.test(e) ? [] : walk(join(p, e))));
}

const uniq = (xs) => [...new Set(xs)].sort();
const all = (src, re) => [...src.matchAll(re)].map((m) => m[1]);

const FEATURE_PROBES = {
  fold: /setCollapsed|setOpen|folded|COLLAPSED/,
  links: /href:\s*['"`]/,
  devOnlyLinks: /devOnly/,
  localeSlot: /locale(Switcher)?\b/i,
  statusSlot: /\bstatus\b/,
  viewportReadout: /innerWidth|viewport/i,
  breakpointReadout: /2xl:inline|breakpoint/i,
  userReadout: /user\?\.email|currentUser/,
  switches: /switches|DevToolbarSwitch/,
  requestLogger: /RequestLogger|request-log/,
  routeMap: /route-?map|RouteMap/i,
  routeAutoplay: /autoplay/i,
  lazyChunk: /next\/dynamic|import\(/,
  payloadAdminMount:
    /admin-dev-bar|admin\.components|AdminDevBar|dev-bar-slot#/,
  tests: /\.(test|spec)\.tsx?$/,
};

const GATE_PROBES = {
  'NODE_ENV===development': /NODE_ENV\s*[!=]==\s*['"]development/,
  'local hostname (client)': /isLocalHostname|window\.location\.hostname/,
  'local hostname (server)': /isLocalDevHostname|onDevHost|isDeveloperMachine/,
  'local-client header': /x-dev-local-client|DEV_LOCAL_CLIENT_HEADER/,
  'opt-out cookie': /cookies\(\)[\s\S]{0,80}DEV_BAR|dev.?bar.*=.*off/i,
  'test flag off': /isTest/,
};

function inventory(name, app) {
  const root = join(homedir(), app.path);
  const files = app.currentImpl
    .flatMap((p) => walk(join(root, p)))
    .filter((f) => SOURCE.test(f));
  const report = {
    app: name,
    root,
    present: existsSync(root),
    stack: app.stack,
    files: files.map((f) => relative(root, f)),
    loc: 0,
    links: [],
    storageKeys: [],
    testIds: [],
    iconImports: [],
    features: {},
    gates: [],
    mountPoints: app.mountPoints,
  };
  let blob = '';
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    // Probe code, not prose: these repos carry long explanatory comments.
    const code = src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/\{\s*\}/g, '');
    if (!/\.(test|spec)\.tsx?$/.test(f)) blob += `\n${code}`;
    report.loc += src.split('\n').length;
    for (const m of src.matchAll(
      /href:\s*['"`]([^'"`]+)['"`][^}]*?label:\s*['"`]([^'"`]+)/g
    )) {
      report.links.push(`${m[2]} → ${m[1]}`);
    }
    for (const m of src.matchAll(
      /label:\s*['"`]([^'"`]+)['"`]\s*,\s*href:\s*['"`]([^'"`]+)/g
    )) {
      report.links.push(`${m[1]} → ${m[2]}`);
    }
    report.storageKeys.push(
      ...all(src, /STORAGE_KEY\s*=\s*['"`]([^'"`]+)/g),
      ...all(src, /:\s*`\$\{prefix\}([a-z_]+)`/g).map((k) => `<prefix>${k}`)
    );
    report.testIds.push(
      ...all(src, /['"]((?:dev-bar|dev-toolbar)[a-z-]*)['"]/g)
    );
    report.iconImports.push(
      ...all(
        src,
        /from\s+['"](react-icons\/\w+|lucide-react|@radix-ui\/react-icons|@phosphor-icons\/react)['"]/g
      )
    );
  }
  report.links = uniq(report.links.filter((l) => l.includes('→')));
  report.storageKeys = uniq(report.storageKeys);
  report.testIds = uniq(report.testIds);
  report.iconImports = uniq(report.iconImports);
  for (const [k, re] of Object.entries(FEATURE_PROBES)) {
    report.features[k] =
      k === 'tests' ? files.some((f) => re.test(f)) : re.test(blob);
  }
  // Gates often live outside the component (layouts, dev-host); scan mounts too.
  let gateBlob = blob;
  for (const mp of app.mountPoints) {
    const p = join(root, mp.split(' ')[0]);
    if (existsSync(p) && statSync(p).isFile()) {
      gateBlob += readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    }
  }
  // These two are decided where the bar is mounted, not inside it.
  for (const k of ['lazyChunk', 'payloadAdminMount']) {
    report.features[k] ||= FEATURE_PROBES[k].test(gateBlob);
  }
  report.gates = Object.entries(GATE_PROBES)
    .filter(([, re]) => re.test(gateBlob))
    .map(([k]) => k);
  return report;
}

const reports = Object.entries(apps)
  .filter(([n]) => !only || n === only)
  .map(([n, a]) => inventory(n, a));

if (asJson) {
  console.log(JSON.stringify(reports, null, 2));
  process.exit(0);
}

const yn = (b) => (b ? '✓' : '·');
const names = reports.map((r) => r.app);
const line = (cells) => `| ${cells.join(' | ')} |`;
const out = [];
out.push(
  '# Dev bar inventory',
  '',
  `_Generated by \`tools/inventory.mjs\` on ${new Date().toISOString().slice(0, 10)}._`,
  ''
);
out.push('## Feature matrix', '');
out.push(line(['feature', ...names]), line(['---', ...names.map(() => ':-:')]));
for (const k of Object.keys(FEATURE_PROBES)) {
  out.push(line([k, ...reports.map((r) => yn(r.features[k]))]));
}
out.push('', '## Gating', '');
out.push(line(['gate', ...names]), line(['---', ...names.map(() => ':-:')]));
for (const k of Object.keys(GATE_PROBES)) {
  out.push(line([k, ...reports.map((r) => yn(r.gates.includes(k)))]));
}
for (const r of reports) {
  out.push('', `## ${r.app}`, '');
  if (!r.present) {
    out.push(`**Missing:** ${r.root} not found.`);
    continue;
  }
  out.push(
    `- Stack: ${Object.entries(r.stack)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ')}`
  );
  out.push(`- Files: ${r.files.length} (${r.loc} lines)`);
  out.push(`- Links: ${r.links.join('; ') || '—'}`);
  out.push(
    `- Storage keys: ${r.storageKeys.map((k) => `\`${k}\``).join(', ') || '—'}`
  );
  out.push(`- Test ids: ${r.testIds.map((k) => `\`${k}\``).join(', ') || '—'}`);
  out.push(`- Icon imports: ${r.iconImports.join(', ') || '—'}`);
  out.push(`- Mount points: ${r.mountPoints.join('; ')}`);
}
console.log(out.join('\n'));
