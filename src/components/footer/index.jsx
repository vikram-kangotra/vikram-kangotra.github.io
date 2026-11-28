import { trackSiteEvent } from '@/analytics/site.mjs';
import Link from 'next/link';
import { Arrow } from '@/components/ui';
import styles from '@/styles/footer.module.css';
export default function Footer() {
  return (
    <footer className={`shell footer ${styles.footer}`}>
      <div className="footer-top">
        <div className={styles.contact}>
          <h2>Get in touch</h2>
          <a className="contact-link" href="mailto:vikramkangotra8055@gmail.com" onClick={() => trackSiteEvent('contact_click', { placement: 'footer' })}>
            Send me an email <Arrow diagonal />
          </a>
        </div>
        <nav className={styles.links} aria-label="Footer navigation">
          <Link href="/#about">About</Link>
          <Link href="/blogs">Writing</Link>
          <Link href="/projects">Projects</Link>
        </nav>
        <div className="footer-social">
          <a href="https://github.com/vikram-kangotra" target="_blank" rel="noopener noreferrer">
            GitHub <Arrow diagonal />
          </a>
          <a
            href="https://www.linkedin.com/in/vikram-kangotra-991352241/"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn <Arrow diagonal />
          </a>
        </div>
      </div>
      <div className="footer-bottom">
        <Link href="/">© {new Date().getFullYear()} Vikram Kangotra</Link>
        <a href="#main-content">Back to top ↑</a>
      </div>
    </footer>
  );
}
