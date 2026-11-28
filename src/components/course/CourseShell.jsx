import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FiArrowUpRight, FiMoon, FiSun } from 'react-icons/fi';
import styles from './course-shell.module.css';

const CourseTheme = createContext({ theme: 'dark', toggleTheme: () => {} });
export const useCourseTheme = () => useContext(CourseTheme);

export default function CourseShell({ children, immersive = false, toolbar, context }) {
  const [theme, setTheme] = useState('dark');
  const { pathname } = useRouter();
  function applyTheme(value) {
    document.documentElement.dataset.courseTheme = value;
    setTheme(value);
  }
  useEffect(() => {
    function sync() {
      let saved = document.documentElement.dataset.courseTheme;
      try { saved = localStorage.getItem('vk-os-course-theme') || 'dark'; } catch { /* Use the current page setting if storage is blocked. */ }
      applyTheme(saved === 'light' ? 'light' : 'dark');
    }
    function onStorage(event) {
      if (event.key === 'vk-os-course-theme' || event.key === null) sync();
    }
    sync();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('vk-os-course-theme', next); } catch { /* Theme works without persistence. */ }
  }
  return <CourseTheme.Provider value={{ theme, toggleTheme }}>
    <div className={`${styles.shell} ${immersive ? styles.immersive : ''}`}>
      <a className={styles.skip} href="#course-content">Skip to learning content</a>
      <header className={styles.header}>
        <Link prefetch={false} href="/learn/os" className={styles.brand} title="Course home"><span className={styles.brandMark}>OS</span><span className={styles.brandLight}>from scratch</span></Link>
        <div className={styles.context}>{context || 'Operating systems'}</div>
        <nav className={styles.navigation} aria-label="Course navigation">
          <Link prefetch={false} href="/learn/os" aria-current={pathname === '/learn/os' ? 'page' : undefined}>Contents</Link>
          <Link prefetch={false} href="/learn/os/reference" aria-current={pathname.startsWith('/learn/os/reference') ? 'page' : undefined}>Topics</Link>
          <Link prefetch={false} href="/learn/os/playground" aria-current={pathname === '/learn/os/playground' ? 'page' : undefined}>Playground</Link>
        </nav>
        <div className={styles.actions}>{toolbar}<button onClick={toggleTheme} aria-label={`Use ${theme === 'dark' ? 'light' : 'dark'} course theme`} title={`Use ${theme === 'dark' ? 'light' : 'dark'} theme`}><FiSun className={styles.sun} aria-hidden="true" /><FiMoon className={styles.moon} aria-hidden="true" /></button><Link prefetch={false} className={styles.homeLink} href="/" aria-label="Back to Vikram Kangotra’s website"><span className={styles.homeFull}>Vikram’s site</span><span className={styles.homeShort}>Site</span><FiArrowUpRight aria-hidden="true" /></Link></div>
      </header>
      <main id="course-content" className={styles.main} tabIndex={-1}>{children}</main>
    </div>
  </CourseTheme.Provider>;
}
