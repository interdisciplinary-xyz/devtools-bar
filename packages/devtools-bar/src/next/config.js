/**
 * `@interdisciplinary/devtools-bar/next/config`: for next.config. Plain
 * JavaScript, so Node loads it before Next compiles anything.
 */

const PACKAGE = '@interdisciplinary/devtools-bar';

/**
 * Adds the package to `transpilePackages`. Needed when it is installed from
 * its git tag, which ships TypeScript source; harmless when installed from
 * npm, which ships JavaScript. Keeps everything else in the config.
 *
 * @template {Record<string, unknown> & { transpilePackages?: string[] }} T
 * @param {T} [nextConfig]
 * @returns {T & { transpilePackages: string[] }}
 */
export function withDevtoolsBar(nextConfig = /** @type {T} */ ({})) {
  const existing = nextConfig.transpilePackages ?? [];
  return {
    ...nextConfig,
    transpilePackages: existing.includes(PACKAGE)
      ? existing
      : [...existing, PACKAGE],
  };
}
