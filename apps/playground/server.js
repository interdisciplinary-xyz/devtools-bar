/**
 * Custom server, exactly the shape empatalk's `apps/web/server.js` uses, so
 * the bar's node half (local-client marking, server request log, route
 * inventory) is exercised for real.
 *
 *   pnpm dev    → NODE_ENV=development, node half on
 *   pnpm start  → NODE_ENV=production, node half absent (as in a deployment)
 */
import { createServer } from 'node:http';
import path from 'node:path';

import next from 'next';

const dev = process.env.NODE_ENV !== 'production';
// Loopback by default. Its profiles use the `dev-or-local-host` gate, which in
// a production build trusts the Host header: a `pnpm start` a LAN can reach
// would show the bar to anyone sending `Host: localhost` (see gate.ts). Set
// HOST=0.0.0.0 only to test from another device, and only under `pnpm dev`.
const hostname = process.env.HOST || '127.0.0.1';
const port = parseInt(process.env.PORT || '3100', 10);

const app = next({ dev, hostname, port });
const nextHandler = app.getRequestHandler();

const devNode = dev
  ? await import('@interdisciplinary/devtools-bar/node')
  : null;
const warmUp = devNode
  ? devNode.withDevWarmUp(
      devNode.withDevRequestLog(nextHandler, {
        port,
        appDir: path.join(process.cwd(), 'src/app'),
      }),
      { port, path: '/api/health' }
    )
  : null;
const handler = warmUp ? warmUp.handler : nextHandler;

await app.prepare();
createServer(handler)
  .once('error', (err) => {
    console.error(err);
    process.exit(1);
  })
  .listen(port, () => {
    console.log(
      `> devtools-bar playground on http://localhost:${port} (${dev ? 'dev' : 'production'})`
    );
    warmUp?.start();
  });
