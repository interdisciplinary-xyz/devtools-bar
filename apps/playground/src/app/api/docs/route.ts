/** Stand-in for the apps' Swagger page: its own `<html>`, reached by a plain anchor. */
export function GET() {
  return new Response(
    `<!doctype html><title>API docs</title><body style="font-family:system-ui;padding:2rem">
<h1>API docs</h1><ul><li>GET /api/health</li><li>GET /api/demo/echo</li><li>GET /api/demo/slow</li></ul>
<p><a href="/">← playground</a></p></body>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } }
  );
}
