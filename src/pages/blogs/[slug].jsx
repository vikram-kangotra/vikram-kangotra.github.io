import { trackSiteEvent } from '@/analytics/site.mjs';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dayjs from 'dayjs';
import { FiChevronDown, FiCopy } from 'react-icons/fi';
import rehypeCodeTitles from 'rehype-code-titles';
import rehypePrism from 'rehype-prism-plus';
import rehypeSlug from 'rehype-slug';
import { getAllBlogs, getBlogFromSlug, getSlug } from '@/utils/mdx';
import { serialize } from 'next-mdx-remote/serialize';
import { MDXRemote } from 'next-mdx-remote';
import CustomLink from '@/components/customlink';
import { SEO, Arrow } from '@/components/ui';
import ContinueOn from '@/components/navigation/ContinueOn';
import projects from '@/constants/projects';
import { SaveButton } from '@/context/ReadingContext';
import { relatedArticles, topicsFor } from '@/constants/topics';
import BootJourney from '@/components/blogs/boot-journey';
import ServerPhoto from '@/components/blogs/server-photo';
import styles from '@/styles/editorial.module.css';
import { articleImages } from '@/constants/siteImages';
function ArticleImage({ alt, ...props }) {
  const imageProps = { ...props };
  delete imageProps.layout;
  const responsive = articleImages[props.src];
  if (responsive) {
    return (
      // Static export uses pre-generated image sizes instead of an image server.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        {...imageProps}
        src={responsive.src}
        srcSet={responsive.srcSet}
        width={imageProps.width || responsive.width}
        height={imageProps.height || responsive.height}
        sizes={`${Number(imageProps.width) || 300}px`}
        alt={alt || responsive.alt}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return (
    <Image
      {...imageProps}
      alt={alt || 'Illustration accompanying the article'}
      sizes="(max-width: 760px) 90vw, 720px"
    />
  );
}
function CodeBlock(props) {
  const code = useRef(null);
  const timer = useRef(null);
  const [label, setLabel] = useState('Copy');
  const language = /(?:^|\s)language-([\w-]+)/.exec(props.className || props.children?.props?.className || '')?.[1];
  const languageNames = { rust: 'Rust', bash: 'Shell', sh: 'Shell', c: 'C', cpp: 'C++', javascript: 'JavaScript', js: 'JavaScript', makefile: 'Makefile', json: 'JSON' };
  const codeLabel = languageNames[language] || language || 'Code';
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code.current.innerText);
      setLabel('Copied!');
    } catch {
      window.getSelection()?.selectAllChildren(code.current);
      setLabel('Code selected');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLabel('Copy'), 2200);
  }
  return (
    <div className="reader-code">
      <div className="reader-code-bar">
        <span>{codeLabel}</span>
        <button type="button" className="copy-code" onClick={copy} title="Copy code block">
          <FiCopy aria-hidden="true" /><span role="status">{label}</span>
        </button>
      </div>
      <pre ref={code} tabIndex={0} aria-label={`${codeLabel} example`} {...props} />
    </div>
  );
}
export default function Blog(props) {
  return <Reader key={props.post.frontmatter.slug} {...props} />;
}
function Reader({ post: { source, frontmatter }, previous, next, allBlogs, relatedProject, initialToc = [] }) {
  const article = useRef(null);
  const toc = initialToc;
  const related = relatedArticles(allBlogs, frontmatter.slug);
  const adjacent = [previous, next].map(slug => allBlogs.find(blog => blog.slug === slug));
  const recommendations = [];
  for (const blog of [...related, ...adjacent, ...allBlogs]) {
    if (!blog || blog.slug === frontmatter.slug || recommendations.some(item => item.slug === blog.slug)) continue;
    recommendations.push(blog);
    if (recommendations.length === 2) break;
  }
  const continuationItems = [
    ...(relatedProject ? [relatedProject] : []),
    ...recommendations.map(blog => ({
      href: `/blogs/${blog.slug}`,
      title: blog.title,
      description: blog.dek || blog.excerpt,
    })),
  ].slice(0, 2);
  const [active, setActive] = useState('');
  const [expandedSections, setExpandedSections] = useState({});
  const [progress, setProgress] = useState(0);
  const readingProgress = useRef(0);
  readingProgress.current = progress;
  useEffect(() => {
    let visibleMs = 0;
    let last = performance.now();
    let visible = !document.hidden;
    let sent = false;
    const check = () => {
      const now = performance.now();
      if (visible) visibleMs += now - last;
      visible = !document.hidden;
      last = now;
      if (!sent && visible && visibleMs >= 15000 && readingProgress.current >= 75) {
        sent = trackSiteEvent('article_engaged', { content_id: frontmatter.slug });
      }
      if (sent) window.clearInterval(interval);
    };
    const interval = window.setInterval(check, 1000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
    };
  }, [frontmatter.slug]);
  const [focus, setFocus] = useState(false);
  const [size, setSize] = useState('normal');
  const [shareLabel, setShareLabel] = useState('Copy link');
  const shareTimer = useRef(null);
  useEffect(() => {
    try {
      const stored = localStorage.getItem('vk-reading-size');
      if (['normal', 'large', 'larger'].includes(stored)) setSize(stored);
    } catch {
      /* Defaults remain usable without storage. */
    }
    return () => clearTimeout(shareTimer.current);
  }, []);
  useEffect(() => {
    const headings = Array.from(article.current.querySelectorAll('h2[id],h3[id]'));
    let frame = null;
    const update = () => {
      frame = null;
      const rect = article.current.getBoundingClientRect();
      const available = Math.max(1, rect.height - window.innerHeight + 150);
      setProgress(Math.round(Math.max(0, Math.min(100, ((150 - rect.top) / available) * 100))));
      let current = '';
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > 190) break;
        current = heading.id;
      }
      setActive(current);
    };
    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    observer?.observe(article.current);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);
  function changeSize(value) {
    setSize(value);
    try {
      localStorage.setItem('vk-reading-size', value);
    } catch {
      /* Keep the selection for this visit. */
    }
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareLabel('Link copied');
    } catch {
      setShareLabel('Copy the URL from your address bar');
    }
    clearTimeout(shareTimer.current);
    shareTimer.current = setTimeout(() => setShareLabel('Copy link'), 3000);
  }
  const sections = [];
  for (const item of toc) {
    const parent = sections[sections.length - 1];
    if (item.level === 3 && parent?.level === 2) parent.children.push(item);
    else sections.push({ ...item, children: [] });
  }
  function contentsLink(item) {
    return <a
            href={`#${item.id}`}
            aria-current={active === item.id ? 'location' : undefined}
            onClick={(event) => {
              if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.currentTarget.closest('details')?.removeAttribute('open');
              const heading = document.getElementById(item.id);
              if (heading) {
                heading.tabIndex = -1;
                requestAnimationFrame(() => heading.focus({ preventScroll: true }));
              }
            }}
          >
            {item.text}
          </a>;
  }
  function contents(surface) {
    return <ol className="article-contents">
      {sections.map(item => {
        const activeBranch = item.id === active || item.children.some(child => child.id === active);
        const key = `${surface}-${item.id}`;
        const open = expandedSections[key] ?? (surface === 'desktop' && activeBranch);
        const groupId = `article-contents-${key}`;
        return <li key={item.id} data-active-branch={activeBranch ? '' : undefined}>
          <div className="toc-entry">
            {contentsLink(item)}
            {item.children.length > 0 && <button
              type="button"
              aria-label={`${open ? 'Hide' : 'Show'} subsections of ${item.text}`}
              aria-controls={groupId}
              aria-expanded={open}
              onClick={() => setExpandedSections(previous => ({ ...previous, [key]: !open }))}
            ><FiChevronDown aria-hidden="true" /></button>}
          </div>
          {item.children.length > 0 && <ol id={groupId} className="toc-sub" hidden={!open}>
            {item.children.map(child => <li key={child.id}>{contentsLink(child)}</li>)}
          </ol>}
        </li>;
      })}
    </ol>;
  }
  return (
    <div className={`shell article-page reader-page ${focus ? 'focus-reading' : ''}`}>
      <div
        className="reading-progress"
        style={{ transform: `scaleX(${progress / 100})` }}
        aria-hidden="true"
      />
      <SEO
        title={`${frontmatter.title}: Vikram Kangotra`}
        description={frontmatter.dek || frontmatter.excerpt}
        path={`/blogs/${frontmatter.slug}`}
        type="article"
        publishedAt={frontmatter.publishedAt}
      />
      <Link className="back-link" href="/blogs">
        ← All writing
      </Link>
      <header className="article-header">
        <h1>{frontmatter.title}</h1>
        {frontmatter.dek && <p className={styles.dek}>{frontmatter.dek}</p>}
        <div className="article-meta">
          <span>By Vikram Kangotra</span>
          <span aria-hidden="true">·</span>
          <time dateTime={frontmatter.publishedAt}>
            {dayjs(frontmatter.publishedAt).format('MMMM D, YYYY')}
          </time>
          <span aria-hidden="true">·</span>
          <span>{frontmatter.readingTime}</span>
        </div>
      </header>
      <div className="reader-toolbar" aria-label="Reading controls">
        {toc.length > 0 && (
          <details className="mobile-toc">
            <summary>Contents</summary>
            {contents('mobile')}
          </details>
        )}
        <details className="reading-options">
          <summary aria-label="Text settings">
            <span className="reading-options-full">Text settings</span>
            <span className="reading-options-short">Text</span>
          </summary>
          <div className="reading-options-panel">
            <div className="font-controls" role="group" aria-label="Reading text size">
              {[
                ['normal', 'A', 'Standard text'],
                ['large', 'A', 'Large text'],
                ['larger', 'A', 'Extra large text'],
              ].map(([value, label, title], index) => (
                <button
                  key={value}
                  className={`font-size-${index}`}
                  aria-label={`${label}: ${title}`}
                  aria-pressed={size === value}
                  onClick={() => changeSize(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button className="focus-toggle" aria-pressed={focus} onClick={() => setFocus(!focus)}>
              <span aria-hidden="true">{focus ? '↔' : '⌖'}</span>
              {focus ? 'Exit focus' : 'Focus mode'}
            </button>
          </div>
        </details>
        <div className="reader-actions">
          <SaveButton slug={frontmatter.slug} title={frontmatter.title} withLabel />
          <button className="share-button" title="Copy article link" onClick={share}>
            <span role="status">{shareLabel}</span>
            <Arrow diagonal />
          </button>
        </div>
      </div>
      <div className="article-layout">
        <article ref={article} className={`article-body prose reading-size-${size}`}>
          <MDXRemote
            {...source}
            components={{
              Image: ArticleImage,
              a: CustomLink,
              pre: CodeBlock,
              BootJourney,
              ServerPhoto,
            }}
          />
        </article>
        {toc.length > 0 && <aside className="article-aside">
          <div className="toc-heading">
            <strong>On this page</strong>
            <span aria-label={`Reading progress ${progress} percent`}>{progress}%</span>
          </div>
          <nav className="desktop-toc" aria-label="Table of contents">
            {contents('desktop')}
          </nav>
        </aside>}
      </div>
      <div className="reader-end">
        <div className={styles.essayEndActions}>
          <nav className="article-topic-links" aria-label="Article topics">
            {topicsFor(frontmatter.slug).map((topic) => (
              <Link href={{ pathname: '/blogs', query: { topic } }} key={topic}>{topic}</Link>
            ))}
          </nav>
          <a
            className={styles.replyLink}
            onClick={() => trackSiteEvent('contact_click', { placement: 'article' })}
            href={`mailto:vikramkangotra8055@gmail.com?subject=${encodeURIComponent(frontmatter.title)}`}
          >
            Reply by email <Arrow diagonal />
          </a>
        </div>
        <ContinueOn
          title={relatedProject ? 'Explore next' : 'Keep reading'}
          indexHref="/blogs"
          indexLabel="Writing archive"
          items={continuationItems}
        />
      </div>
    </div>
  );
}
export async function getStaticPaths() {
  const paths = (await getSlug()).map((slug) => ({ params: { slug } }));

  return {
    paths,
    fallback: false,
  };
}

export async function getStaticProps({ params }) {
  const { slug } = params;
  const { content, frontmatter } = await getBlogFromSlug(slug);
  const initialToc = [];
  function collectHeadings() {
    return (tree) => {
      const text = (node) =>
        node.type === 'text' ? node.value : (node.children || []).map(text).join('');
      function visit(node) {
        if (
          node.type === 'element' &&
          (node.tagName === 'h2' || node.tagName === 'h3') &&
          node.properties?.id
        ) {
          initialToc.push({
            id: String(node.properties.id),
            text: text(node),
            level: node.tagName === 'h2' ? 2 : 3,
          });
        }
        (node.children || []).forEach(visit);
      }
      visit(tree);
    };
  }

  const mdxSource = await serialize(content, {
    mdxOptions: {
      rehypePlugins: [rehypeSlug, collectHeadings, rehypePrism, rehypeCodeTitles],
    },
  });

  const allBlogs = await getAllBlogs();
  const currentIndex = allBlogs.findIndex((blog) => blog.slug === slug);
  const project = projects.find(item => item.relatedPost === slug);

  return {
    props: {
      post: { source: mdxSource, frontmatter },
      previous: allBlogs[currentIndex + 1]?.slug || null,
      next: allBlogs[currentIndex - 1]?.slug || null,
      relatedProject: project ? { href: `/projects/${project.slug}`, title: project.name, description: project.description } : null,
      allBlogs,
      initialToc,
    },
  };
}
