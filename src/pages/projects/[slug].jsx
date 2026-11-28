import { trackSiteEvent } from '@/analytics/site.mjs';
import { getAllBlogs } from '@/utils/mdx';
import Link from 'next/link';
import { useId, useState } from 'react';
import projects from '@/constants/projects';
import CompilerTrace from '@/components/projects/compiler-trace';
import styles from '@/styles/project-case.module.css';
import { SEO } from '@/components/ui';
import ContinueOn from '@/components/navigation/ContinueOn';
import { projectEvidence } from '@/constants/projectEvidence';

function ProjectScreenshot({ project, lead, evidence }) {
  const id = useId();
  const [active, setActive] = useState(null);
  const region = evidence?.regions?.find(item => item.label === active);
  return (
    <div>
      <figure className={styles.shot}>
        <div className={styles.imageFrame} id={`${id}-image`}>
      {/* The static export serves pre-generated responsive image sizes. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={project.imageSrc.src}
        srcSet={project.imageSrcSet}
        width={project.imageSrc.width}
        height={project.imageSrc.height}
        alt={project.imageAlt || `Screenshot from ${project.name}`}
        sizes={lead ? '(max-width: 760px) 92vw, 50vw' : '(max-width: 760px) 92vw, 1100px'}
        loading={lead ? 'eager' : 'lazy'}
        decoding="async"
      />
        {region && <span
          className={styles.regionMark}
          aria-hidden="true"
          style={{ left: `${region.box[0]}%`, top: `${region.box[1]}%`, width: `${region.box[2]}%`, height: `${region.box[3]}%` }}
        />}
        </div>
        <figcaption>
          <span>{evidence?.caption || project.imageCaption || `Screenshot from ${project.name}`}</span>
          <a href={project.imageSrc.src} target="_blank" rel="noopener noreferrer">
            Open full-size screenshot
          </a>
        </figcaption>
      </figure>
      {evidence?.regions && <div className={styles.imageGuide}>
        <div className={styles.imageControls} role="group" aria-label="Inspect the screenshot">
          <button type="button" onClick={() => setActive(null)} aria-pressed={!active} aria-controls={`${id}-image`}>Full view</button>
          {evidence.regions.map(item => <button key={item.label} type="button" onClick={() => setActive(item.label)} aria-pressed={active === item.label} aria-controls={`${id}-image`}>{item.label}</button>)}
        </div>
        <p aria-live="polite">{region?.description || 'Choose a part of the screenshot to see what it shows.'}</p>
      </div>}
    </div>
  );
}

export default function Project({ project, relatedPost }) {
  const nextProject =
    projects[(projects.findIndex((item) => item.slug === project.slug) + 1) % projects.length];
  const hasTrace = project.slug === 'proto-rs';
  const evidence = projectEvidence[project.slug];
  const nextItems = [
    ...(relatedPost ? [{ href: `/blogs/${relatedPost.slug}`, title: relatedPost.title, description: relatedPost.dek }] : []),
    { href: `/projects/${nextProject.slug}`, title: nextProject.name, description: nextProject.description },
  ];
  return (
    <div className={`shell project-detail ${styles.case}`}>
      <SEO
        title={`${project.name}: Vikram Kangotra`}
        description={project.description}
        path={`/projects/${project.slug}`}
      />
      <Link className="back-link" href="/projects">
        ← All projects
      </Link>

      <header className={styles.opening}>
        <div className={styles.intro}>
          <h1>{project.name}</h1>
          <p>{project.detail}</p>
          <ul className={styles.tags} aria-label="Technologies">
            {project.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          <a
            className={styles.source}
            href={project.href}
            onClick={() => trackSiteEvent('project_source_click', { content_id: project.slug })}
            target="_blank"
            rel="noopener noreferrer"
          >
            View source
          </a>
        </div>
        <div className={styles.openingVisual}>
          {hasTrace ? <CompilerTrace /> : <ProjectScreenshot key={project.slug} project={project} evidence={evidence} lead />}
        </div>
      </header>

      {hasTrace && (
        <>
          <section className={styles.architecture} aria-labelledby="proto-case-title">
            <h2 id="proto-case-title">What the compiler handles</h2>
            <div>
              <h3>Read the source language</h3>
              <p>
                The Rust frontend turns program text into a structure the compiler can work with.
              </p>
              <h3>Stop at LLVM IR</h3>
              <p>
                LLVM takes over after that. I can inspect the instructions the frontend produced
                without having to write a machine-code backend.
              </p>
            </div>
          </section>
          <ProjectScreenshot project={project} />
        </>
      )}
      {evidence?.note && <section className={styles.caseNote} aria-labelledby="project-observation">
        <h2 id="project-observation">{evidence.note.title}</h2>
        <p>{evidence.note.text}</p>
      </section>}

      <div className={styles.continuation} data-continue-project>
        <ContinueOn title="Explore more work" indexHref="/projects" indexLabel="All projects" items={nextItems} />
      </div>
    </div>
  );
}
export function getStaticPaths() {
  return {
    paths: projects.map((project) => ({ params: { slug: project.slug } })),
    fallback: false,
  };
}
export async function getStaticProps({ params }) {
  const project = projects.find((p) => p.slug === params.slug);
  if (!project) return { notFound: true };
  const blogs = await getAllBlogs();
  const relatedPost = blogs.find(blog => blog.slug === project.relatedPost) || null;
  return { props: { project, blogs, relatedPost } };
}
