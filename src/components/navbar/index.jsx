import { trackSiteEvent } from '@/analytics/site.mjs';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useRef, useState } from 'react';
import QuickSearch from '@/components/blogs/QuickSearch';
import { useTheme } from '@/context/ThemeContext';
import { SignalTrigger } from '@/components/signal/signal';
export default function Navbar({ blogs }) {
  const { pathname, events } = useRouter();
  const [open, setOpen] = useState(false);
  const menuToggle = useRef(null);
  const menuLinks = useRef(null);
  const closeMenu = useCallback(() => setOpen(false), []);
  const { theme, toggleTheme } = useTheme();
  useEffect(() => {
    const close = () => setOpen(false);
    events.on('routeChangeStart', close);
    return () => events.off('routeChangeStart', close);
  }, [events]);
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape' && !e.target.closest?.('dialog[open]')) {
        setOpen(false);
        menuToggle.current?.focus();
      }
    };
    if (!open) return;
    const clickOutside = (event) => {
      if (
        !menuLinks.current?.contains(event.target) &&
        !menuToggle.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', clickOutside);
    document.addEventListener('focusin', clickOutside);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', clickOutside);
      document.removeEventListener('focusin', clickOutside);
    };
  }, [open]);

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    requestAnimationFrame(() =>
      menuLinks.current?.querySelector('a')?.focus({ preventScroll: true })
    );
  }

  return (
    <header className="site-header">
      <nav className="shell nav" aria-label="Main navigation">
        <Link href="/" className="wordmark" aria-label="Vikram Kangotra, home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="monogram" src="/favicon.svg" width={28} height={28} alt="" />
          <span className="wordmark-name">Vikram Kangotra</span>
        </Link>
        <div className={`nav-links ${open ? 'is-open' : ''}`} id="navigation" ref={menuLinks}>
          <Link href="/#about" onClick={() => setOpen(false)}>
            About
          </Link>
          <Link
            href="/projects"
            aria-current={pathname.startsWith('/projects') ? 'page' : undefined}
          >
            Projects
          </Link>
          <Link href="/blogs" aria-current={pathname.startsWith('/blogs') ? 'page' : undefined}>
            Writing
          </Link>
          <Link
            href="/learn/os"
            aria-current={pathname.startsWith('/learn/os') ? 'page' : undefined}
          >
            OS course
          </Link>
          <a href="mailto:vikramkangotra8055@gmail.com" onClick={() => trackSiteEvent('contact_click', { placement: 'header' })} className="nav-contact">
            Contact
          </a>
        </div>
        <div className="nav-actions">
          <QuickSearch blogs={blogs} onOpen={closeMenu} />
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              {theme === 'dark' ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                </>
              ) : (
                <path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z" />
              )}
            </svg>
          </button>
          <SignalTrigger />
          <button
            id="menu-toggle"
            ref={menuToggle}
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="navigation"
            onClick={toggleMenu}
          >
            {open ? 'Close' : 'Menu'} <span aria-hidden="true">{open ? '−' : '+'}</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
