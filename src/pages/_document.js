import Document, { Html, Head, Main, NextScript } from 'next/document';

class MyDocument extends Document {
  static async getInitialProps(ctx) {
    const initialProps = await Document.getInitialProps(ctx);
    return { ...initialProps };
  }

  render() {
    return (
      <Html lang="en">
        <Head>
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){var root=document.documentElement,site='dark',course='dark';try{if(localStorage.getItem('theme')==='light')site='light';if(localStorage.getItem('vk-os-course-theme')==='light')course='light'}catch(e){}root.classList.toggle('dark',site==='dark');root.setAttribute('data-course-theme',course)})()`,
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
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
