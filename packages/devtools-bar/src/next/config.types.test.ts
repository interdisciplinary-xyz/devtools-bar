import type { NextConfig } from 'next';
import { describe, expectTypeOf, it } from 'vitest';

import { withDevtoolsBar } from './config.js';

describe('withDevtoolsBar types', () => {
  it('accepts a typed NextConfig and keeps its type', () => {
    const nextConfig: NextConfig = { poweredByHeader: false };
    const wrapped = withDevtoolsBar(nextConfig);
    expectTypeOf(wrapped).toExtend<NextConfig>();
    expectTypeOf(wrapped.transpilePackages).toEqualTypeOf<string[]>();
  });
});
