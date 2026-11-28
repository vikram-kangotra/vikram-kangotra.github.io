import { trackSiteEvent } from '@/analytics/site.mjs';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import dayjs from 'dayjs';
import { topicsFor } from '@/constants/topics';
import { rankWriting } from '@/utils/writingSearch';
import { SaveButton, useReading } from '@/context/ReadingContext';
import FeaturedNote from './featured-note';
import styles from '@/styles/editorial.module.css';

export default function Explorer({ blogs }) {
  const router = useRouter();
  const { saved, ready, storageAvailable } = useReading();
  const query = typeof router.query.q === 'string' ? router.query.q.trim() : '';
  const topic = typeof router.query.topic === 'string' ? router.query.topic : '';
  const isSaved = router.query.view === 'saved';
  const [draft, setDraft] = useState(query);
  const queryInput = useRef(null);
  useEffect(() => setDraft(query), [query]);

  const allTopics = blogs.flatMap((blog) => topicsFor(blog.slug));
  const topics = allTopics.filter((tag, index) => allTopics.indexOf(tag) === index).sort();
  const filteredTopic = topics.includes(topic) ? topic : '';
  const featured = blogs.find((blog) => blog.featured);
  const browsing = !query && !filteredTopic && !isSaved;
  const matchingFilters = blogs.filter(
    (blog) =>
      (!isSaved || saved.includes(blog.slug)) &&
      (!filteredTopic || topicsFor(blog.slug).includes(filteredTopic))
  );
  const results = rankWriting(matchingFilters, query);
  const entries = browsing ? results.filter((blog) => blog.slug !== featured?.slug) : results;
  const savedCount = ready ? blogs.filter((blog) => saved.includes(blog.slug)).length : 0;
  const loadingSaved = isSaved && !ready;
  const filtered = !!(query || filteredTopic);
  const empty = entries.length === 0 && !loadingSaved;
  const years = [];
  if (browsing) {
    for (const blog of entries) {
      const year = dayjs(blog.publishedAt).format('YYYY');
      let group = years[years.length - 1];
      if (!group || group.year !== year) {
        group = { year, posts: [] };
        years.push(group);
      }
      group.posts.push(blog);
    }
  }

  function setFilters(next) {
    const options = { q: query, topic: filteredTopic, view: isSaved ? 'saved' : '', ...next };
    const queryParams = Object.fromEntries(Object.entries(options).filter(([, value]) => value));
    return router.replace({ pathname: '/blogs', query: queryParams }, undefined, {
      shallow: true,
      scroll: false,
    });
  }

  async function clearFilters() {
    setDraft('');
    queryInput.current?.focus({ preventScroll: true });
    const navigated = await setFilters({ q: '', topic: '' });
    if (navigated && document.activeElement === queryInput.current) {
      queryInput.current?.scrollIntoView({ block: 'nearest' });
    }
  }

  function renderEntry(blog, Heading, inYear = false) {
    const subject = topicsFor(blog.slug)[0];
    return (
      <article key={blog.slug} className={styles.archiveEntry}>
        <p className={styles.archiveMeta}>
          <time dateTime={blog.publishedAt}>
            {dayjs(blog.publishedAt).format(inYear ? 'MMM D' : 'MMM D, YYYY')}
          </time>
          <span>{blog.readingTime}</span>
        </p>
        <div className={styles.archiveCopy}>
          <Heading>
            <Link href={`/blogs/${blog.slug}`} onClick={() => {
              if (query) trackSiteEvent('writing_search_select', {
                placement: 'archive_search', content_id: blog.slug, result_count: results.length,
              });
            }}>{blog.title}</Link>
          </Heading>
          <p>{blog.dek || blog.excerpt}</p>
          {subject && !filteredTopic && (
            <Link
              className={styles.archiveSubject}
              href={{ pathname: '/blogs', query: { topic: subject, ...(isSaved ? { view: 'saved' } : {}) } }}
              shallow
              scroll={false}
            >
              {subject}
            </Link>
          )}
        </div>
        <SaveButton slug={blog.slug} title={blog.title} />
      </article>
    );
  }

  return (
    <section className={styles.archive} id="stories" aria-label="Writing archive">
      {browsing && <FeaturedNote blog={featured} />}
      <header className={styles.archiveHeader}>
        <h2>{isSaved ? 'Reading list' : browsing ? 'Archive' : 'Search results'}</h2>
        <Link
          className={styles.archiveSwitch}
          href={isSaved ? '/blogs' : { pathname: '/blogs', query: { view: 'saved' } }}
          shallow
          scroll={false}
        >
          {isSaved ? 'All writing' : `Reading list${savedCount ? ` (${savedCount})` : ''}`}
        </Link>
      </header>
      <form
        className={styles.archiveTools}
        action="/blogs"
        role="search"
        aria-label="Search writing"
        onSubmit={(event) => {
          event.preventDefault();
          const value = draft.trim();
          if (value) trackSiteEvent('writing_search', {
            placement: 'archive', result_count: rankWriting(matchingFilters, value).length,
          });
          setFilters({ q: value });
        }}
      >
        <label>
          <span className="sr-only">Search writing</span>
          <input
            ref={queryInput}
            type="search"
            name="q"
            placeholder="Search writing…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <button type="submit">Search</button>
        <label>
          <span className="sr-only">Filter by topic</span>
          <select
            name="topic"
            value={filteredTopic}
            onChange={(event) => setFilters({ topic: event.target.value, q: draft.trim() })}
          >
            <option value="">All topics</option>
            {topics.map((tag) => (
              <option key={tag}>{tag}</option>
            ))}
          </select>
        </label>
      </form>
      {!browsing && !empty && (
        <div className={styles.archiveStatus}>
          <p role="status">{loadingSaved
            ? 'Loading your reading list…'
            : `${entries.length} ${entries.length === 1 ? 'story' : 'stories'}${filteredTopic ? ` about ${filteredTopic}` : ''}`}</p>
          {filtered && <button type="button" onClick={clearFilters}>Clear filters</button>}
        </div>
      )}
      {entries.length > 0 && <div className={styles.archiveList}>
        {browsing
          ? years.map(({ year, posts }) => (
              <section key={year} className={styles.archiveYear} aria-labelledby={`archive-${year}`}>
                <h3 id={`archive-${year}`}>{year}</h3>
                <div>{posts.map((blog) => renderEntry(blog, 'h4', true))}</div>
              </section>
            ))
          : entries.map((blog) => renderEntry(blog, 'h3'))}
      </div>}
      {empty && (
        <div className={styles.archiveEmpty}>
          <div role="status">
            <h3>{filtered ? 'No matching stories' : isSaved ? 'No saved stories yet' : 'No stories yet'}</h3>
            <p>{filtered
              ? <>Try a shorter search{isSaved ? ' within your saved stories' : ' or pick another topic'}.{query && <> Nothing matched “<bdi>{query}</bdi>”.</>}</>
              : isSaved
                ? storageAvailable
                  ? 'Use the bookmark next to any story to save it in this browser.'
                  : 'Use the bookmark next to any story to keep it for this visit.'
                : 'Check back for new writing.'}</p>
          </div>
          {(filtered || isSaved) && <div className={styles.emptyActions}>
            {filtered && <button type="button" onClick={clearFilters}>Clear filters</button>}
            {(isSaved || !filtered) && <Link href="/blogs" shallow scroll={false}>Browse writing</Link>}
          </div>}
        </div>
      )}
    </section>
  );
}
