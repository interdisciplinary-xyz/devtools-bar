/** Adds `@interdisciplinary/devtools-bar` to `transpilePackages`, keeping the rest of the config. */
export declare function withDevtoolsBar<T extends object>(
  nextConfig?: T & { transpilePackages?: string[] }
): T & { transpilePackages: string[] };
