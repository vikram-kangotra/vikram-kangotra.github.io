import Link from 'next/link';
import { Arrow } from '@/components/ui';
import ProjectVisual from './project-visual';
export default function ProjectCard({ project, heading: Heading = 'h2', lead = false, screenshot = false }) {
  return (
    <Link
      className={`project-card${lead ? ' project-card-lead' : ''}`}
      href={`/projects/${project.slug}`}
    >
      {screenshot ? (
        <div className="project-card-shot">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={project.imageSrc.src}
            srcSet={project.imageSrcSet}
            sizes={lead ? '(max-width: 760px) 92vw, 51vw' : '(max-width: 760px) 92vw, 32vw'}
            width={project.imageSrc.width}
            height={project.imageSrc.height}
            alt={project.imageAlt}
            loading={lead ? 'eager' : 'lazy'}
            decoding="async"
          />
        </div>
      ) : <ProjectVisual visual={project.visual} />}
      <div className="project-card-body">
        <Heading>
          {project.name}
          <Arrow />
        </Heading>
        <p>{project.description}</p>
        <div className="tags">
          {project.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      </div>
    </Link>
  );
}
