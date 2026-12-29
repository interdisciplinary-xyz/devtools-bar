import { RequestButtons } from './request-buttons';

const PORT = process.env.PORT || '3100';

/**
 * SSR self-fetches: recorded by the node half as `srv` requests and tagged
 * with this page, so the live log and route map attribute them here.
 */
async function ssrFetch(path: string) {
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}${path}`, {
      cache: 'no-store',
    });
    return `${res.status}`;
  } catch (e) {
    return `failed (${(e as Error).message})`;
  }
}

export default async function RequestDemo() {
  const [echo, health] = await Promise.all([
    ssrFetch('/api/demo/echo?from=ssr'),
    ssrFetch('/api/health'),
  ]);
  return (
    <>
      <h1>Request demo</h1>
      <p className='pg-lede'>
        This page made two server-side requests while rendering (echo {echo},
        health {health}). They appear in the bar as <code>srv</code>. The
        buttons make browser requests (<code>web</code>). Open{' '}
        <strong>API → Show list</strong>.
      </p>
      <RequestButtons />
    </>
  );
}
