export const dynamic = 'force-dynamic';

const PORT = process.env.PORT || '3100';

export async function GET(req: Request) {
  const url = new URL(req.url);
  // `chain=1`: an API route making its own outgoing request, recorded as srv.
  if (url.searchParams.get('chain')) {
    await fetch(`http://127.0.0.1:${PORT}/api/health`, { cache: 'no-store' });
  }
  return Response.json({ echo: Object.fromEntries(url.searchParams) });
}
