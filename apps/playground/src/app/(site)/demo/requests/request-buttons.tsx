'use client';

import { useState } from 'react';

const CALLS: [string, string][] = [
  ['GET echo', '/api/demo/echo?from=browser'],
  ['Slow (1.2 s)', '/api/demo/slow'],
  ['500 error', '/api/demo/error'],
  ['Big payload (150 kB)', '/api/demo/big'],
  ['Health', '/api/health'],
];

export function RequestButtons() {
  const [last, setLast] = useState<string>('');
  const call = async (url: string) => {
    const res = await fetch(url).catch(() => null);
    setLast(`${url} → ${res?.status ?? 'network error'}`);
  };
  return (
    <>
      <p className='pg-actions'>
        {CALLS.map(([label, url]) => (
          <button
            key={url}
            type='button'
            className='pg-btn'
            onClick={() => call(url)}
          >
            {label}
          </button>
        ))}
        <button
          type='button'
          className='pg-btn'
          onClick={() =>
            Promise.all([1, 2, 3].map(() => call('/api/demo/echo?from=dup')))
          }
        >
          Fire duplicates ×3
        </button>
        <button
          type='button'
          className='pg-btn'
          onClick={() =>
            fetch('/api/demo/echo?from=server-chain&chain=1').then((r) =>
              setLast(`chain → ${r.status}`)
            )
          }
        >
          API route that calls another (srv via)
        </button>
        <button
          type='button'
          className='pg-btn'
          onClick={() =>
            fetch('/api/graphql', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                operationName: 'Posts',
                query: 'query Posts { Posts { docs { id } } }',
              }),
            }).then((r) => setLast(`GraphQL Posts → ${r.status}`))
          }
        >
          GraphQL query (Payload /api/graphql)
        </button>
      </p>
      <p className='pg-muted' aria-live='polite'>
        {last}
      </p>
    </>
  );
}
