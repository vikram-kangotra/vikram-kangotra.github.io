import { trackSiteEvent } from '@/analytics/site.mjs';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import styles from './signal.module.css';
import InsideChip from './inside-chip';
import { openingPulseMs, openingReadMs, signalTrace } from './opening.mjs';

const SignalContext = createContext(null);

export function SignalTrigger({ children }) {
  const launch = useContext(SignalContext);
  const { events } = useRouter();
  const trigger = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.signalOpening !== 'pending') return undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const introCharge = document.getElementById('signal-opening-charge');
    const elapsed = introCharge?.getAnimations?.()[0]?.currentTime ?? 0;
    const revealPage = () => {
      if (root.dataset.signalOpening === 'pending') delete root.dataset.signalOpening;
    };
    const skipOnKey = (event) => {
      if (['Escape', 'Tab', ' ', 'PageDown', 'ArrowDown'].includes(event.key)) revealPage();
    };
    const timer = window.setTimeout(() => {
      if (root.dataset.signalOpening !== 'pending') return;
      if (motion.matches || document.hidden || !trigger.current) {
        revealPage();
        return;
      }
      launch(trigger.current, 'autoplay');
    }, Math.max(0, openingReadMs + openingPulseMs - elapsed));
    window.addEventListener('keydown', skipOnKey);
    window.addEventListener('wheel', revealPage, { passive: true });
    window.addEventListener('pointerdown', revealPage, { passive: true });
    motion.addEventListener('change', revealPage);
    events.on('routeChangeStart', revealPage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', skipOnKey);
      window.removeEventListener('wheel', revealPage);
      window.removeEventListener('pointerdown', revealPage);
      motion.removeEventListener('change', revealPage);
      events.off('routeChangeStart', revealPage);
    };
  }, [events, launch]);

  return (
    <button ref={trigger} type="button" className={styles.trigger} title="Follow the Signal"
      aria-label="one layer down — Follow the Signal" aria-haspopup="dialog" data-signal-trigger=""
      onClick={(event) => launch(event.currentTarget, 'unprompted')}>
      {children}
      <svg className={styles.heroCircuit} viewBox="0 0 170 25" preserveAspectRatio="none" aria-hidden="true">
        <path className={styles.heroWire} d={signalTrace} />
        <g className={styles.heroTerminal}>
          <path d="M128 11v7l3 3h6M141 11h10l4-4h6" />
          <circle cx="138" cy="21" r="1.5" />
          <circle cx="162" cy="7" r="1.5" />
          <circle className={styles.heroContact} cx="163" cy="20" r="2.3" data-signal-origin="" />
        </g>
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
    if (origin.current) return;
    origin.current = { source, automatic: discovery === 'autoplay' };
    trackSiteEvent('signal_start', { path_type: route.current, discovery });
    setOpen(true);
  }, []);

  const close = useCallback((result) => {
    const run = origin.current;
    if (!run) return;
    origin.current = null;
    trackSiteEvent('signal_result', { path_type: route.current, result });
    setOpen(false);
    if (run.automatic) delete document.documentElement.dataset.signalOpening;
    if (!run.automatic && result !== 'navigation') {
      requestAnimationFrame(() => { if (run.source.isConnected) run.source.focus({ preventScroll: true }); });
    }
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
      {open && <InsideChip source={origin.current.source} automatic={origin.current.automatic}
        pathType={route.current} cancel={cancel} finish={finish} />}
    </SignalContext.Provider>
  );
}
