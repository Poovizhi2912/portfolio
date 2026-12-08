import type { Project } from '../config/site'
import { closeShowcase } from '../lib/viewMode'
import { CodeIcon, ExternalLinkIcon } from './Icons'
import { ProjectThumb } from './ProjectThumb'

export function ProjectDetailCard({
  project,
  index,
  total,
}: {
  project: Project | undefined
  index: number
  total: number
}) {
  if (!project) return null

  const tags = project.tags?.length ? project.tags : ['React']
  const features = project.features?.length
    ? project.features
    : [project.description]

  return (
    <article className="detailCard" aria-live="polite">
      <header className="detailHead">
        <h3 className="detailTitle">{project.title}</h3>
        {project.subtitle && <p className="detailSub">{project.subtitle}</p>}
      </header>

      <figure className="detailMedia">
        <ProjectThumb project={project} />
        <div className="detailActions">
          {project.url && (
            <a href={project.url} target="_blank" rel="noopener noreferrer" className="detailBtn">
              Live Demo <ExternalLinkIcon width={15} height={15} />
            </a>
          )}
          {project.repoUrl && (
            <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="detailBtn">
              View Code <CodeIcon width={15} height={15} />
            </a>
          )}
        </div>
      </figure>

      <ul className="detailTags">
        {tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <div className="detailFeatures">
        <h4>✨ Feature Highlights</h4>
        <ul>
          {features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>

      <footer className="detailFoot">
        <button type="button" className="detailBack" onClick={closeShowcase}>
          ← Back to all projects
        </button>
        <span className="detailCount">
          Project {index + 1} of {total}
        </span>
      </footer>
    </article>
  )
}