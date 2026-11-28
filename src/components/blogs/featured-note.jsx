import Link from 'next/link';
import ServerPhoto from './server-photo';
import styles from '@/styles/editorial.module.css';

export default function FeaturedNote({ blog, heading: Heading = 'h2' }) {
  if (!blog) return null;
  return (
    <aside className={styles.featured} aria-label="Recommended reading">
      <div className={styles.featureCopy}>
        <Heading className={styles.featureTitle}>{blog.title}</Heading>
        <p>{blog.excerpt}</p>
        <Link className={styles.read} href={`/blogs/${blog.slug}`}>
          Read the essay <span>· {blog.readingTime}</span>
        </Link>
      </div>
      <ServerPhoto sizes="(max-width: 600px) 100vw, (max-width: 1000px) 48vw, 560px" />
    </aside>
  );
}
