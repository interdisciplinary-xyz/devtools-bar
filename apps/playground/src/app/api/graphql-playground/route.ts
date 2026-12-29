/** Stand-in for Payload's GraphQL playground, the target of `payloadDevtoolsLinks`' GraphQL link. */
export function GET() {
  return new Response(
    `<!doctype html><title>GraphQL playground</title><body style="font-family:system-ui;padding:2rem">
<h1>GraphQL playground</h1><p>Payload serves its GraphQL playground here; the endpoint is <code>POST /api/graphql</code>.</p>
<p><a href="/">← playground</a></p></body>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } }
  );
}
