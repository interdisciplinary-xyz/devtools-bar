import { withDevtoolsBar } from '@interdisciplinary/devtools-bar/next/config';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The custom server sets `x-dev-local-client`; Next must not drop it.
  poweredByHeader: false,
};

// Adds the package to `transpilePackages`: in this workspace it is TypeScript source.
export default withDevtoolsBar(nextConfig);
