// Server-only by its `next/headers` import: Next refuses to bundle it into a
// client component. No `import 'server-only'`: that package throws in every
// runtime but a React Server Components build, so each consumer's unit tests
// would need a stub just to import this entry point.
import { cookies, headers } from 'next/headers';

import {
  DEV_LOCAL_CLIENT_HEADER,
  DEV_LOCAL_CLIENT_TOKEN_ENV,
} from '../protocol.js';
import {
  decideDevtoolsBar,
  type DevtoolsBarGateDecision,
  type DevtoolsBarGateOptions,
} from './gate';

/**
 * Server-component render gate. Call it in each shell's layout (and in the
 * Payload `admin.components` wrapper, since Payload renders its own `<html>`):
 *
 *   if (await shouldRenderDevtoolsBar({ mode: 'dev-only' })) { … }
 *
 * `NODE_ENV` is inlined at build time, so in `dev-only` mode a production
 * build short-circuits without reading a header. Reads `Host`, the
 * local-client header and cookies; never `X-Forwarded-Host`.
 */
export async function explainDevtoolsBarGate(
  options: DevtoolsBarGateOptions = {}
): Promise<DevtoolsBarGateDecision> {
  const nodeEnv = process.env.NODE_ENV;
  if (
    nodeEnv !== 'development' &&
    (options.mode ?? 'dev-only') === 'dev-only'
  ) {
    return { render: false, reason: 'production build (dev-only mode)' };
  }
  const [h, c] = await Promise.all([headers(), cookies()]);
  return decideDevtoolsBar(
    {
      nodeEnv,
      host: h.get('host'),
      localClientHeader: h.get(DEV_LOCAL_CLIENT_HEADER),
      // Set by the node half when it loads (`./node`), in this process.
      localClientToken: process.env[DEV_LOCAL_CLIENT_TOKEN_ENV],
      cookie: (name) => c.get(name)?.value,
    },
    options
  );
}

export async function shouldRenderDevtoolsBar(
  options: DevtoolsBarGateOptions = {}
): Promise<boolean> {
  return (await explainDevtoolsBarGate(options)).render;
}
