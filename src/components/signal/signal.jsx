import { trackSiteEvent } from '@/analytics/site.mjs';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import styles from './signal.module.css';
import InsideChip from './inside-chip';

const SignalContext = createContext(null);
const hintKey = 'vk-signal-hint-v1';
let hintHandled = false;

function hasHandledHint() {
  if (hintHandled) return true;
  try { return window.localStorage.getItem(hintKey) === '1'; }
  catch { return false; }
}

function rememberHint() {
  hintHandled = true;
  try { window.localStorage.setItem(hintKey, '1'); }
  catch { /* Remember it for this visit if storage is unavailable. */ }
}

export function SignalTrigger() {
  const launch = useContext(SignalContext);
  const { pathname } = useRouter();
  const [hinted, setHinted] = useState(false);
  const shownHere = useRef(false);

  useEffect(() => {
    setHinted(false);
    shownHere.current = false;
    if (pathname !== '/' || hasHandledHint()) return undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer;
    const eligible = () => !motion.matches && !document.hidden && window.scrollY < 80 && !hasHandledHint();
    const schedule = () => {
      window.clearTimeout(timer);
      if (!eligible()) return;
      timer = window.setTimeout(() => {
        if (!eligible() || document.querySelector('dialog[open]')) return;
        rememberHint();
        shownHere.current = true;
        setHinted(true);
        trackSiteEvent('signal_hint_shown', { placement: 'home' });
      }, 3800);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    motion.addEventListener('change', schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
      window.removeEventListener('scroll', schedule);
      motion.removeEventListener('change', schedule);
    };
  }, [pathname]);

  return (
    <button type="button" className={styles.trigger} title="Follow the Signal"
      aria-label="Follow the Signal" aria-haspopup="dialog" data-signal-trigger=""
      data-signal-hint={hinted ? '' : undefined}
      onClick={(event) => {
        rememberHint();
        setHinted(false);
        launch(event.currentTarget, shownHere.current ? 'after_hint' : 'unprompted');
        shownHere.current = false;
      }}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
        <rect x="5.5" y="5.5" width="13" height="13" rx="1" />
        <rect x="9" y="9" width="6" height="6" rx=".45" />
        <path d="M8 3v2.5m4-2.5v2.5m4-2.5v2.5M8 18.5V21m4-2.5V21m4-2.5V21M3 8h2.5M3 12h2.5M3 16h2.5m13-8H21m-2.5 4H21m-2.5 4H21" />
      </svg>
    </button>
  );
}

export function SignalProvider({ children }) {
  const { events } = useRouter();
  const [open, setOpen] = useState(false);
  const origin = useRef(null);
  const route = useRef('cold');

  const launch = useCallback((source, discovery) => {
    origin.current = source;
    trackSiteEvent('signal_start', { path_type: route.current, discovery });
    setOpen(true);
  }, []);

  const close = useCallback((result) => {
    const trigger = origin.current;
    origin.current = null;
    if (trigger) trackSiteEvent('signal_result', { path_type: route.current, result });
    setOpen(false);
    requestAnimationFrame(() => { if (trigger?.isConnected) trigger.focus({ preventScroll: true }); });
  }, []);

  const cancel = useCallback(() => close('dismissed'), [close]);
  const finish = useCallback((result = 'completed') => {
    close(result);
    if (result === 'completed') route.current = route.current === 'cold' ? 'warm' : 'cold';
  }, [close]);

  useEffect(() => {
    if (!open) return;
    const onNavigate = () => close('navigation');
    const root = document.documentElement;
    const gutter = window.innerWidth - root.clientWidth;
    // Preserve page geometry without reserving a strip in the dialog's top layer.
    root.style.setProperty('--signal-scrollbar', `${Math.max(0, gutter)}px`);
    root.classList.add(styles.scrollLock);
    events.on('routeChangeStart', onNavigate);
    return () => {
      root.classList.remove(styles.scrollLock);
      root.style.removeProperty('--signal-scrollbar');
      events.off('routeChangeStart', onNavigate);
    };
  }, [close, events, open]);

  return (
    <SignalContext.Provider value={launch}>
      {children}
      {open && <InsideChip source={origin.current} pathType={route.current} cancel={cancel} finish={finish} />}
    </SignalContext.Provider>
  );
}
