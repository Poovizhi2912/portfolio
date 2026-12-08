import { forwardRef, type CSSProperties } from 'react'
import type { Project } from '../config/site'
import { CodeIcon, ExternalLinkIcon } from './Icons'
import { ProjectThumb } from './ProjectThumb'

type ShowcaseCardProps = {
  project: Project | undefined
  index: number
  total: number
  onBack?: () => void
  className?: string
  style?: CSSProperties
  onMouseEnter?: () => void
  onMouseLeave?: () => void
}

/** Glass project detail panel (hover card). */
export const ShowcaseCard = forwardRef<HTMLElement, ShowcaseCardProps>(function ShowcaseCard(
  {
    project,
    index,
    total,
    onBack,
    className,
    style,
    onMouseEnter,
    onMouseLeave,
  },
  ref,
) {
  if (!project) return null

  const tags = project.tags?.length ? project.tags : ['React']
  const features = project.features?.length
    ? project.features
    : [project.description]

  return (
    <article
      ref={ref}
      className={['detailCard', className].filter(Boolean).join(' ')}
      style={style}
      aria-live="polite"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <header className="detailHead">
        <h3 className="detailTitle">{project.title}</h3>
        {project.subtitle && <p className="detailSub">{project.subtitle}</p>}
      </header>

      <figure className="detailMedia">
        <ProjectThumb project={project} />
        <div className="detailActions">
          {project.url && (
            <a href={project.url} target="_blank" rel="noopener noreferrer" className="detailBtn">
              Live Demo <ExternalLinkIcon width={12} height={12} />
            </a>
          )}
          {project.repoUrl && (
            <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="detailBtn">
              View Code <CodeIcon width={12} height={12} />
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
        {onBack ? (
          <button type="button" className="detailBack" onClick={onBack}>
            ← Back to all projects
          </button>
        ) : (
          <span />
        )}
        <span className="detailCount">
          Project {index + 1} of {total}
        </span>
      </footer>
    </article>
  )
})