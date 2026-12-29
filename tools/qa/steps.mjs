/**
 * Every check a pull request has to pass, in the order `pnpm qa` runs them: cheapest first, so a
 * typo fails in seconds. This list replaced the GitHub Actions `ci` workflow; nothing here needs
 * a secret or the network beyond the install.
 */
export const STEPS = [
  {
    id: 'install',
    label: 'Install',
    command: 'pnpm install --frozen-lockfile',
  },
  {
    id: 'gate',
    label: 'Lint, format, typecheck, tests',
    command: 'pnpm gate',
  },
  {
    id: 'package',
    label: 'npm package build (dist/, 9 entry points load in Node)',
    command: 'pnpm build:package',
  },
  {
    id: 'playground',
    label: 'Playground production build',
    command: 'pnpm build',
  },
  {
    id: 'not-shipped',
    label: 'The bar ships only in on-demand chunks',
    command: 'pnpm check:not-shipped --allow-lazy',
  },
  {
    id: 'docs',
    label: 'Docs site build (GitHub Pages base path)',
    command: 'pnpm docs:build',
    env: { DOCS_BASE_PATH: '/devtools-bar' },
  },
];
