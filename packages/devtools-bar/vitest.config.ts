import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The package's tsconfig keeps `jsx: preserve` for Next; tests need a transform.
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      'server-only': fileURLToPath(
        new URL('./test-stubs/server-only.ts', import.meta.url)
      ),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
