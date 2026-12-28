/** A dynamic route: the route map lists it as a pattern with each visited path under it. */
export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <>
      <h1>Blog: {slug}</h1>
      <p className='pg-lede'>
        Pattern route <code>/blog/[slug]</code>. Try <a href='/blog/another-post'>another post</a>.
      </p>
    </>
  );
}
