export const dynamic = 'force-dynamic';

export async function GET() {
  await new Promise((r) => setTimeout(r, 1200));
  return Response.json({ slow: true });
}
