import { trackSiteEvent } from '@/analytics/site.mjs';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { topicsFor } from '@/constants/topics';
import { rankWriting } from '@/utils/writingSearch';
export default function QuickSearch({ blogs = [], onOpen }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const input = useRef(null);
  const resultList = useRef(null);
  const following = useRef(false);
  const router = useRouter();
  const [query, setQuery] = useState('');
  const trimmed = query.trim();
  const matches = rankWriting(blogs, trimmed);
  const results = matches.slice(0, trimmed ? 6 : 3);
  function close() {
    dialog.current?.close();
  }
  const open = useCallback(() => {
    if (!dialog.current || dialog.current.open) return;
    onOpen?.();
    setQuery('');
    dialog.current.showModal();
    if (resultList.current) resultList.current.scrollTop = 0;
    input.current?.focus({ preventScroll: true });
  }, [onOpen]);
  const recordSelection = (slug) => {
    if (trimmed) trackSiteEvent('writing_search_select', {
      placement: 'quick_search', content_id: slug, result_count: matches.length,
    });
  };
  function closeForResult(event) {
    if (event && (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    following.current = true;
    close();
  }
  useEffect(() => {
    function key(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    }
    document.addEventListener('keydown', key);
    const change = () => dialog.current?.close();
    const complete = () => {
      if (!following.current) return;
      following.current = false;
      requestAnimationFrame(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
    };
    const cancel = () => {
      if (!following.current) return;
      following.current = false;
      trigger.current?.focus();
    };
    router.events.on('routeChangeStart', change);
    router.events.on('routeChangeComplete', complete);
    router.events.on('routeChangeError', cancel);
    return () => {
      document.removeEventListener('keydown', key);
      router.events.off('routeChangeStart', change);
      router.events.off('routeChangeComplete', complete);
      router.events.off('routeChangeError', cancel);
    };
  }, [router.events, open]);
  function navigate(event) {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const items = [input.current, ...dialog.current.querySelectorAll('.quick-result')];
      const current = items.indexOf(document.activeElement);
      const next = current < 0
        ? (event.key === 'ArrowDown' ? 0 : items.length - 1)
        : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }
    if (event.key === 'Enter' && document.activeElement === input.current) {
      event.preventDefault();
      if (trimmed) trackSiteEvent('writing_search', { placement: 'quick_search', result_count: matches.length });
      if (results.length) {
        recordSelection(results[0].slug);
        closeForResult();
        router.push(`/blogs/${results[0].slug}`);
      }
    }
  }
  return (
    <>
      <button
        ref={trigger}
        className="quick-search-trigger"
        onClick={open}
        aria-label="Search writing"
        aria-keyshortcuts="Meta+K Control+K"
        title="Search writing"
        aria-haspopup="dialog"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="6" />
          <path d="m15 15 5 5" />
        </svg>
        <span aria-hidden="true">Search writing</span>
        <kbd aria-hidden="true">⌘ K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="quick-search-dialog"
        aria-labelledby="quick-search-title"
        onKeyDown={navigate}
        onClose={() => { if (!following.current) trigger.current?.focus(); }}
        onClick={(e) => {
          if (e.target === dialog.current) {
            const b = dialog.current.getBoundingClientRect();
            if (
              e.clientX < b.left ||
              e.clientX > b.right ||
              e.clientY < b.top ||
              e.clientY > b.bottom
            )
              close();
          }
        }}
      >
        <div className="quick-search-controls">
          <div className="quick-search-top">
          <h2 id="quick-search-title">Search writing</h2>
          <button className="dialog-close" onClick={close} title="Close search (Esc)">
            Close
          </button>
          </div>
        <label htmlFor="quick-search-input" className="sr-only">
          Search all posts
        </label>
        <input
          ref={input}
          id="quick-search-input"
          type="search"
          placeholder="Search stories and topics…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        </div>
        <div className="quick-results" ref={resultList}>
          <p className="quick-results-title" aria-hidden="true">
            {trimmed
              ? `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`
              : 'Recent articles'}
          </p>
          <p className="sr-only" role="status">
            {matches.length} {matches.length === 1 ? 'article' : 'articles'}
            {trimmed ? ` matching ${trimmed}` : ''}.
            {matches.length > results.length
              ? ` Showing the first ${results.length}; browse all writing for every result.`
              : ''}
          </p>
          {results.map((blog) => (
            <Link
              className="quick-result"
              key={blog.slug}
              href={`/blogs/${blog.slug}`}
              onClick={(event) => { recordSelection(blog.slug); closeForResult(event); }}
            >
              <span>{blog.title}</span>
              <small>{topicsFor(blog.slug).join(' / ')}</small>
            </Link>
          ))}
          {results.length === 0 && (
            <div className="quick-empty">
              <strong>
                {blogs.length && trimmed ? `Nothing matched “${trimmed}”.` : 'No articles to show.'}
              </strong>
              <p>
                {blogs.length
                  ? 'Try a topic like boot, Rust, or GSoC.'
                  : 'Try the writing archive instead.'}
              </p>
            </div>
          )}
          <Link
            href={trimmed && matches.length ? { pathname: '/blogs', query: { q: trimmed } } : '/blogs'}
            className="quick-result quick-all"
            onClick={closeForResult}
          >
            {trimmed && matches.length ? 'See results in the writing archive' : 'Browse the writing archive'}
          </Link>
        </div>
        <div className="quick-hint">
          <span>↑ ↓ to navigate · Enter to open</span>
          <span>Esc to close</span>
        </div>
      </dialog>
    </>
  );
}
