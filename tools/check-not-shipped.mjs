#!/usr/bin/env node
/**
 * Prove the devtools bar is NOT in a consumer app's production client bundle.
 *
 * Generalised from empatalk's `scripts/tools/check-dev-toolbar-not-shipped.mjs`.
 * Run AFTER `next build` in the consumer. Minifiers rename identifiers but keep
 * string literals, so we scan the client static chunks for literals that only
 * the bar contains.
 *
 *   node tools/check-not-shipped.mjs --app respect.click
 *   node tools/check-not-shipped.mjs --dir ~/Code/empatalk-app/apps/web/.next
 *   node tools/check-not-shipped.mjs --app youdesc --marker "Brand voice"
 *
 * Markers: the shared defaults below, plus `packages/devtools-bar/markers.json`
 * once the package exists (so the package owns its own fingerprint), plus any
 * `--marker` flags.
 *
 * Scans `.js` and `.css` (a misplaced `styles.css` import ships rules without JS).
 *
 * `--allow-lazy`: for apps whose gate shows the bar on a LOCAL production build
 * (`dev-or-local-host`: youdesc, respect.click). There the bar must be in the
 * build, but only in on-demand chunks: ones that no manifest except Next's
 * `react-loadable-manifest.json` (the `next/dynamic` / `import()` list)
 * references, so no page loads them unless the gate renders the bar. Without
 * the flag any hit fails (empatalk: `dev-only`, the build must hold nothing).
 *
 * Exit 0 clean, 1 leak found, 2 no build to scan.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);

const DEFAULT_MARKERS = [
  // empatalk protocol (packages/dev-toolbar/src/protocol.js)
  '/__dev/request-log',
  '/__dev/routes',
  'x-dev-local-client',
  // shared DOM fingerprint of all three current bars
  'data-dev-bar',
  'Developer tools',
  'Dev toolbar',
];

let markers = [...DEFAULT_MARKERS];
const pkgMarkers = join(here, '..', 'packages', 'devtools-bar', 'markers.json');
if (existsSync(pkgMarkers)) {
  markers.push(...JSON.parse(readFileSync(pkgMarkers, 'utf8')));
}
args.forEach((a, i) => a === '--marker' && markers.push(args[i + 1]));
markers = [...new Set(markers)];

let nextDir = flag('--dir');
const appName = flag('--app');
if (!nextDir && appName) {
  const { apps } = JSON.parse(readFileSync(join(here, 'apps.json'), 'utf8'));
  const app = apps[appName];
  if (!app) {
    console.error(`Unknown app "${appName}". Known: ${Object.keys(apps).join(', ')}`);
    process.exit(2);
  }
  nextDir = join(homedir(), app.path, app.nextDir);
}
if (!nextDir) {
  console.error('Usage: check-not-shipped.mjs --app <name> | --dir <path/to/.next>');
  process.exit(2);
}
nextDir = nextDir.replace(/^~/, homedir());
const staticDir = join(nextDir, 'static');

if (!existsSync(staticDir)) {
  console.error(`✗ ${staticDir} not found — run a production build first.`);
  process.exit(2);
}

// A dev build (`next dev`) also writes .next/static, and SHOULD contain the bar.
const buildId = join(nextDir, 'BUILD_ID');
if (!existsSync(buildId)) {
  console.error(`✗ ${nextDir} has no BUILD_ID — that is a dev build, not a production one.`);
  process.exit(2);
}

const walk = (d, keep) =>
  readdirSync(d).flatMap((e) => {
    const f = join(d, e);
    return statSync(f).isDirectory() ? walk(f, keep) : keep(f) ? [f] : [];
  });
const allowLazy = args.includes('--allow-lazy');

// Every manifest that makes a page load a chunk up front (build-manifest,
// client-reference manifests, middleware/app build manifests …). The lazy
// list, react-loadable-manifest.json, is left out on purpose.
const eagerManifests = walk(
  nextDir,
  (f) =>
    !f.startsWith(staticDir) &&
    !f.includes(`${join(nextDir, 'cache')}`) &&
    /manifest[^/]*\.(json|js)$/.test(f) &&
    !f.endsWith('react-loadable-manifest.json')
)
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');
const loadsUpFront = (file) => eagerManifests.includes(file.split('/').pop());

const hits = [];
// In CSS, the public hooks (`[data-devtools-bar]`, `data-rows`) are fair game
// for a host's own stylesheet (youdesc lifts its rows with
// `html:has([data-devtools-bar])`). The package's stylesheet is told apart by
// its internal `.dtb-*` classes, which hosts must not target.
const CSS_MARKERS = ['.dtb-row', '.dtb-actions', '.dtb-spacer'];
for (const file of walk(staticDir, (f) => /\.(js|css)$/.test(f))) {
  const src = readFileSync(file, 'utf8');
  const these = file.endsWith('.css') ? CSS_MARKERS : markers;
  for (const m of these) if (src.includes(m)) hits.push({ file, m });
}

if (!hits.length) {
  console.log(`✓ ${markers.length} markers, 0 hits in ${staticDir}: the bar is not shipped.`);
  process.exit(0);
}
const eager = hits.filter((h) => loadsUpFront(h.file));
if (allowLazy && !eager.length) {
  const files = [...new Set(hits.map((h) => h.file))];
  console.log(`✓ The bar is only in on-demand chunk(s), loaded by no page up front:`);
  for (const f of files) console.log(`  ${f}`);
  process.exit(0);
}
console.error('✗ Devtools bar code found in the production client bundle:');
for (const h of hits) {
  const where = loadsUpFront(h.file) ? 'loaded up front' : 'on-demand chunk';
  console.error(`  ${h.file} contains "${h.m}" (${where})`);
}
if (!allowLazy && !eager.length) {
  console.error('  Only on-demand chunks: pass --allow-lazy for a dev-or-local-host app.');
}
process.exit(1);
