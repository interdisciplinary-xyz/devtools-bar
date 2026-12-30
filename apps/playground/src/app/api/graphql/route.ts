/**
 * Stand-in for Payload's `/api/graphql` endpoint: answers any operation with
 * empty data, so the request log has a GraphQL request to label.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    operationName?: string;
  } | null;
  return Response.json({
    data: { __typename: 'Query', operationName: body?.operationName ?? null },
  });
}
