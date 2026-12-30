export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ error: 'simulated failure' }, { status: 500 });
}
