import Link from 'next/link';
import { SEO, Arrow } from '@/components/ui';
import styles from '@/styles/not-found.module.css';

export default function NotFound() {
  return (
    <div className={`shell ${styles.page}`}>
      <SEO title="Page not found: Vikram Kangotra" path="/404" description="Find an essay, browse projects, or return to the homepage." />
      <section aria-labelledby="not-found-title">
        <h1 id="not-found-title">Page not found.</h1>
        <p>The page may have moved, or the address might be incomplete.</p>
        <Link href="/" className={styles.home}>
          Back to home <Arrow />
        </Link>
      </section>
      <section className={styles.recovery} aria-labelledby="recovery-title">
        <h2 id="recovery-title">Looking for an essay?</h2>
        <form action="/blogs" method="get" role="search" aria-labelledby="recovery-title">
          <label className="sr-only" htmlFor="missing-page-query">Search writing</label>
          <input id="missing-page-query" name="q" type="search" placeholder="Try Rust or WebAssembly" />
          <button type="submit">Search</button>
        </form>
        <nav aria-label="Other places to explore">
          <Link href="/blogs">All writing <Arrow /></Link>
          <Link href="/projects">Projects <Arrow /></Link>
        </nav>
      </section>
    </div>
  );
}
