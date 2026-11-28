import { ReadingProvider } from '@/context/ReadingContext';
import Footer from '@/components/footer';
import Navbar from '@/components/navbar';
import { ThemeProvider } from '@/context/ThemeContext';
import { SignalProvider } from '@/components/signal/signal';
import SiteAnalytics from '@/analytics/SiteAnalytics';
import '@/styles/globals.css';
import '@/styles/type-system.css';
import '@/styles/code-theme.css';
import '@/styles/custom-code-theme.css';
import '@/styles/code-line-number.css';

export default function App({ Component, pageProps }) {
  return (
    <ThemeProvider>
      <ReadingProvider>
        <SignalProvider>
          {Component.coursePage ? <Component {...pageProps} /> : <>
            <a className="skip-link" href="#main-content">Skip to content</a>
            <Navbar blogs={pageProps.blogs || pageProps.allBlogs || []} />
            <main id="main-content" tabIndex={-1}><Component {...pageProps} /></main>
            <Footer />
          </>}
          <SiteAnalytics />
        </SignalProvider>
      </ReadingProvider>
    </ThemeProvider>
  );
}
