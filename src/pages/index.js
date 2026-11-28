import { trackSiteEvent } from '@/analytics/site.mjs';
import Link from 'next/link';
import { useRef } from 'react';
import dayjs from 'dayjs';
import { SEO, Arrow } from '@/components/ui';
import styles from '@/styles/workbench.module.css';
import ProjectCard from '@/components/projects/project-card';
import { SignalTrigger } from '@/components/signal/signal';
import { signalCopy } from '@/components/signal/opening.mjs';
import ScrollStory from '@/components/home/scroll-story';
import projects from '@/constants/projects';
import { getAllBlogs } from '@/utils/mdx';
import { SaveButton } from '@/context/ReadingContext';

function HomeNote({ blog, subject, lead = false }) {
  return (
    <article className={styles.homeNote} data-lead={lead ? '' : undefined} data-scroll-reveal>
      <div className={styles.noteMeta}>
        <span>{subject}</span>
        <time dateTime={blog.publishedAt}>{dayjs(blog.publishedAt).format('MMM D, YYYY')}</time>
        <span>{blog.readingTime}</span>
      </div>
      <h3><Link href={`/blogs/${blog.slug}`}>{blog.title} <Arrow /></Link></h3>
      <p>{blog.dek || blog.excerpt}</p>
      <SaveButton slug={blog.slug} title={blog.title} />
    </article>
  );
}

export default function Home({ blogs }) {
  const storyRef = useRef(null);
  const featured = blogs.find((blog) => blog.featured);
  const selectedNotes = [
    { slug: 'wraping-up-gsoc-2024-with-videolan', subject: 'WebAssembly' },
    { slug: 'a-twist-of-fate', subject: 'Desktop apps' },
  ].flatMap(({ slug, subject }) => {
    const blog = blogs.find((item) => item.slug === slug && item.slug !== featured?.slug);
    return blog ? [{ blog, subject }] : [];
  });
  const selectedProjects = projects.filter((project) =>
    ['proto-rs', 'wirebyte'].includes(project.slug)
  );
  return (
    <>
      <SEO
        title="Vikram Kangotra — Software engineer"
        description="I’m Vikram Kangotra. I build to understand how software works, and share what I learn so the next curious person has somewhere to start."
      />
      <div className={styles.home} ref={storyRef}>
        <ScrollStory storyRef={storyRef} />
        <section className={styles.hero} aria-labelledby="home-title">
          <h1 className={styles.name} id="home-title">Vikram Kangotra</h1>
          <div className={styles.intro}>
            <p className={styles.lead}>
              {signalCopy.first} {signalCopy.second}{' '}
              <SignalTrigger>{signalCopy.phrase}</SignalTrigger>.
            </p>
            <div className={styles.actions}>
              <a className={styles.primary} href="#about">
                Get to know me
              </a>
              <a className={styles.secondary} href="mailto:vikramkangotra8055@gmail.com" onClick={() => trackSiteEvent('contact_click', { placement: 'home' })}>
                Say hello
              </a>
            </div>
          </div>
        </section>

        <section id="about" className={styles.about} aria-labelledby="about-title" tabIndex={-1}>
          <h2 id="about-title" data-scroll-reveal>I learn by building.</h2>
          <div className={styles.aboutCopy}>
            <p className={styles.aboutOpening} data-scroll-reveal>
              I like the moment when a black box stops being one.
            </p>
            <p>
              When I wanted to know how a line of code turns into instructions, I built a small
              compiler. Building one gave me something I could poke at. I could change one thing,
              see what broke, and figure out why.
            </p>
            <p>
              Once something makes sense, I write down the part I wish someone had explained
              to me. I hope it gives the next person with the same question somewhere to start.
            </p>
            <a className={styles.secondary} href="#stories">
              Read my writing <Arrow />
            </a>
          </div>
        </section>

        <section
          className={`home-writing ${styles.writing}`}
          id="stories"
          aria-labelledby="latest-writing-title"
          tabIndex={-1}
        >
          <div className="home-section-heading" data-scroll-reveal>
            <div>
              <h2 id="latest-writing-title">Writing</h2>
            </div>
            <Link className="text-link" href="/blogs">
              All writing <Arrow />
            </Link>
          </div>
          <div className={styles.noteIndex}>
            {featured && <HomeNote blog={featured} subject="Systems" lead />}
            <div className={styles.noteCompanions}>
              {selectedNotes.map(({ blog, subject }) => <HomeNote key={blog.slug} blog={blog} subject={subject} />)}
            </div>
          </div>
        </section>

        <section className="home-work" aria-labelledby="selected-work-title">
          <div className="home-section-heading" data-scroll-reveal>
            <div>
              <h2 id="selected-work-title">Selected projects</h2>
            </div>
            <Link className="text-link" href="/projects">
              All {projects.length} projects <Arrow />
            </Link>
          </div>
          <div className="project-grid" data-scroll-reveal>
            {selectedProjects.map((project) => (
              <ProjectCard heading="h3" key={project.slug} project={project} />
            ))}
          </div>
          <p className={styles.courseAside}>
            If you’d rather build along, try my{' '}
            <Link href="/learn/os" prefetch={false}>
              interactive OS course
            </Link>
            .
          </p>
        </section>
      </div>
    </>
  );
}
export async function getStaticProps() {
  return { props: { blogs: await getAllBlogs() } };
}
