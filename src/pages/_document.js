import Document, { Html, Head, Main, NextScript } from 'next/document';
import { openingPulseMs, openingReadMs, openingStyles, openingType, signalTrace } from '@/components/signal/opening.mjs';

function typed(keys) {
  return keys.map(({ char, at, dwell, last }, i) =>
    char === ' ' ? char : (
      <span key={i} className="signal-opening-key" data-last={last ? '' : undefined}
        style={{ '--key-at': `${at}ms`, '--key-dwell': `${dwell}ms` }}>{char}</span>
    )
  );
}

class MyDocument extends Document {
  static async getInitialProps(ctx) {
    const initialProps = await Document.getInitialProps(ctx);
    return { ...initialProps };
  }

  render() {
    const home = this.props.__NEXT_DATA__.page === '/';
    return (
      <Html lang="en">
        <Head>
          {home && <style dangerouslySetInnerHTML={{ __html: openingStyles }} />}
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){var root=document.documentElement,site='dark',course='dark';try{if(localStorage.getItem('theme')==='light')site='light';if(localStorage.getItem('vk-os-course-theme')==='light')course='light'}catch(e){}root.classList.toggle('dark',site==='dark');root.setAttribute('data-course-theme',course);if(location.pathname==='/'&&!location.hash&&window.HTMLDialogElement&&matchMedia('(prefers-reduced-motion: no-preference)').matches){root.dataset.signalOpening='pending';setTimeout(function(){if(root.dataset.signalOpening==='pending')delete root.dataset.signalOpening},${openingReadMs + openingPulseMs + 1100})}})()`,
            }}
          />
          <link rel="preload" href="/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
          <meta
            name="google-site-verification"
            content="mfXmatB1-JrCwUSXz5TVVuR5zK5cn0N9-QzpM87jtgs"
          />
          <link rel="icon" href="/assets/brand/vk-32.png" type="image/png" sizes="32x32" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any" />
          <link rel="apple-touch-icon" href="/assets/brand/vk-180.png" sizes="180x180" />
          <link rel="manifest" href="/manifest.json" />
        </Head>
        <body>
          {home && <div id="signal-opening" aria-hidden="true">
            <p>
              <span className="signal-opening-words signal-opening-lead">{typed(openingType.first)}</span>{' '}
              <span className="signal-opening-words signal-opening-line">{typed(openingType.second)}</span>{' '}
              <span className="signal-opening-label">
                <span className="signal-opening-words">{typed(openingType.phrase.slice(0, -1))}</span>
                <svg viewBox="0 0 170 25" preserveAspectRatio="none" fill="none">
                  <path className="signal-opening-wire" d={signalTrace + 'M128 11v7l3 3h6M141 11h10l4-4h6'} />
                  <path id="signal-opening-charge" pathLength="1" d={signalTrace} />
                  <circle className="signal-opening-pad" cx="138" cy="21" r="1.5" />
                  <circle className="signal-opening-pad" cx="162" cy="7" r="1.5" />
                  <circle id="signal-opening-contact" cx="163" cy="20" r="2.3" />
                  <circle className="signal-opening-spark" r="2">
                    <animateMotion path={signalTrace} begin={`${openingReadMs}ms`} dur={`${openingPulseMs}ms`} fill="freeze" />
                  </circle>
                </svg>
              </span><span className="signal-opening-words">{typed(openingType.phrase.slice(-1))}</span>
            </p>
          </div>}
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
