export default function AdminHome() {
  return (
    <>
      <h1>CMS dashboard</h1>
      <p className='pg-lede'>
        A separate shell with its own chrome, like Payload&apos;s{' '}
        <code>/admin</code>. The bar is mounted here with{' '}
        <code>shell=&quot;admin&quot;</code>, and its fold state is shared with
        the site (same origin, one key).
      </p>
    </>
  );
}
