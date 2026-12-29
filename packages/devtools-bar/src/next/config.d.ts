/** Adds `@interdisciplinary/devtools-bar` to `transpilePackages`, keeping the rest of the config. */
export declare function withDevtoolsBar<
  T extends Record<string, unknown> & { transpilePackages?: string[] },
>(nextConfig?: T): T & { transpilePackages: string[] };
