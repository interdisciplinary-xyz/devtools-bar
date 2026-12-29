import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** Exit code for a missing or invalid `tools/apps.local.json` (2 means "no build" in check-not-shipped). */
export const CONFIG_ERROR = 3;

function fail(message) {
  console.error(`tools/apps.local.json: ${message}`);
  process.exit(CONFIG_ERROR);
}

/**
 * The consumer apps from `tools/apps.local.json`. That file is local and
 * gitignored: it names repos on this machine. `tools/apps.example.json` shows
 * its shape.
 */
export function loadApps() {
  const file = join(here, 'apps.local.json');
  if (!existsSync(file)) {
    const old = existsSync(join(here, 'apps.json'))
      ? ' Found tools/apps.json, its old name: rename it.'
      : '';
    fail(
      `not found. Copy tools/apps.example.json to tools/apps.local.json and list your apps.${old}`
    );
  }
  let config;
  try {
    config = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`not valid JSON (${error.message}).`);
  }
  const apps = config?.apps;
  if (
    !apps ||
    typeof apps !== 'object' ||
    Array.isArray(apps) ||
    !Object.keys(apps).length
  ) {
    fail(
      'needs an "apps" object with at least one app, as in tools/apps.example.json.'
    );
  }
  return apps;
}
