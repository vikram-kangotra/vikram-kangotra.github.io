import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { useRouter } from 'next/router';
import { measurementId, startSiteAnalytics } from './site.mjs';

export default function SiteAnalytics() {
  const router = useRouter();
  const route = useRef(router.pathname);
  route.current = router.pathname;
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const analytics = startSiteAnalytics();
    if (!analytics) return undefined;
    let frame;
    const record = (restored = false) => {
      analytics.pageView(window.location.href, {
        route: route.current,
        title: document.title,
        referrer: document.referrer,
        restored,
      });
    };
    const routeComplete = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => record());
    };
    const pageShow = (event) => { if (event.persisted) record(true); };
    record();
    setEnabled(true);
    router.events.on('routeChangeComplete', routeComplete);
    window.addEventListener('pageshow', pageShow);
    return () => {
      window.cancelAnimationFrame(frame);
      router.events.off('routeChangeComplete', routeComplete);
      window.removeEventListener('pageshow', pageShow);
    };
  }, [router.events]);

  return enabled
    ? <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />
    : null;
}
