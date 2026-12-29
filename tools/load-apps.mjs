import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/**
 * The consumer apps from `tools/apps.json`. That file is local and gitignored:
 * it names repos on this machine. `tools/apps.example.json` shows its shape.
 */
export function loadApps() {
  const file = join(here, 'apps.json');
  if (!existsSync(file)) {
    console.error(
      'tools/apps.json not found. Copy tools/apps.example.json to tools/apps.json and list your apps.'
    );
    process.exit(2);
  }
  return JSON.parse(readFileSync(file, 'utf8')).apps;
}
