import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The package's tsconfig keeps `jsx: preserve` for Next; tests need a transform.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
