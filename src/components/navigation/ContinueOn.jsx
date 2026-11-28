import { useId } from 'react';
import Link from 'next/link';
import { Arrow } from '@/components/ui';
import styles from '@/styles/continuation.module.css';

export default function ContinueOn({ title, indexHref, indexLabel, items }) {
  const id = useId();
  return (
    <nav className={styles.region} aria-labelledby={id}>
      <div className={styles.heading}>
        <h2 id={id}>{title}</h2>
        <Link className={styles.index} href={indexHref}>{indexLabel} <Arrow /></Link>
      </div>
      <ul className={styles.entries}>
        {items.map(({ href, title: label, description }, index) => (
          <li key={href}>
            <Link className={styles.entry} href={href} aria-labelledby={`${id}-entry-${index}`} aria-describedby={description ? `${id}-description-${index}` : undefined}>
              <div>
                <span className={styles.entryTitle} id={`${id}-entry-${index}`}>{label}</span>
                {description && <p id={`${id}-description-${index}`}>{description}</p>}
              </div>
              <Arrow />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
