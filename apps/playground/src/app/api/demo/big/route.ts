export const dynamic = 'force-dynamic';

/** 150 kB: flagged red by the logger's size heuristic (≥100 kB). */
export function GET() {
  return Response.json({ blob: 'x'.repeat(150 * 1024) });
}
