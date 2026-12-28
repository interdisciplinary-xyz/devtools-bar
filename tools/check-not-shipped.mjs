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

const walk = (d) =>
  readdirSync(d).flatMap((e) => {
    const f = join(d, e);
    return statSync(f).isDirectory() ? walk(f) : f.endsWith('.js') ? [f] : [];
  });

const hits = [];
for (const file of walk(staticDir)) {
  const src = readFileSync(file, 'utf8');
  for (const m of markers) if (src.includes(m)) hits.push({ file, m });
}

if (!hits.length) {
  console.log(`✓ ${markers.length} markers, 0 hits in ${staticDir}: the bar is not shipped.`);
  process.exit(0);
}
console.error('✗ Devtools bar code found in the production client bundle:');
for (const h of hits) console.error(`  ${h.file} contains "${h.m}"`);
process.exit(1);
