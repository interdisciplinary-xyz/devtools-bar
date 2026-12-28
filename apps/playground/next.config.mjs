/** @type {import('next').NextConfig} */
const nextConfig = {
  // The package ships TypeScript source, like empatalk's `packages/dev-toolbar`.
  transpilePackages: ['@interdisciplinary/devtools-bar'],
  // The custom server sets `x-dev-local-client`; Next must not drop it.
  poweredByHeader: false,
};

export default nextConfig;
