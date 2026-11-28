import { getAllBlogs } from '@/utils/mdx';
import { SEO } from '@/components/ui';
import Explorer from '@/components/blogs/Explorer';
export default function Writing({ blogs }) {
  return (
    <div className="shell writing-home">
      <SEO
        title="Writing: Vikram Kangotra"
        description="Explore notes on Rust, WebAssembly, open source, and the journey of learning by building."
        path="/blogs"
      />
      <div className="writing-intro">
        <h1>Writing</h1>
        <p>Notes on what happens beneath the surface of software, and what I learn building it.</p>
      </div>
      <Explorer blogs={blogs} />
    </div>
  );
}
export async function getStaticProps() {
  return { props: { blogs: await getAllBlogs() } };
}
