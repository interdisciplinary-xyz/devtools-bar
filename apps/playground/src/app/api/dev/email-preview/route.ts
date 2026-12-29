import { notFound } from 'next/navigation';

/** A `devOnly` link target: exists under `next dev` only, 404 in a production build. */
export function GET() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }
  return new Response(
    `<!doctype html><title>Email preview</title><body style="font-family:system-ui;padding:2rem">
<h1>Email preview (dev only)</h1><p>Welcome to the playground!</p><p><a href="/">← back</a></p></body>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } }
  );
}
