/**
 * `@interdisciplinary/devtools-bar/node` — the plain-Node half, imported by the host
 * app's custom `server.js` in development only:
 *
 *   const node = await import('@interdisciplinary/devtools-bar/node');
 *   const warmUp = node.withDevWarmUp(
 *     node.withDevRequestLog(handler, {
 *       port,
 *       appDir: path.join(process.cwd(), 'src/app/(frontend)'),
 *     }),
 *     { port, path: '/api/pages?limit=1&depth=0' }
 *   );
 *   // … createServer(warmUp.handler).listen(port, () => warmUp.start());
 *
 * Both wrappers install nothing unless `NODE_ENV === 'development'` when they are
 * called (then `/__dev/*` is a 404), so set it before this import runs.
 *
 * Loading this module also sets `process.env.DEVTOOLS_BAR_LOCAL_TOKEN`, the
 * per-process token the render gate (`./next`, `localClient: 'header'`) expects.
 *
 * Plain ESM JavaScript (JSDoc types): no TS loader runs at that point.
 */
export { withDevRequestLog } from './request-log.js';
export { withDevWarmUp } from './warm-up.js';
