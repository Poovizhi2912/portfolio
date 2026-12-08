import type { CSSProperties } from 'react'
import type { Project } from '../config/site'
import { ArrowIcon } from './Icons'
import { ProjectThumb } from './ProjectThumb'

export function ProjectCard({
  project,
  index,
  selected,
  onHover,
}: {
  project: Project
  index: number
  selected?: boolean
  onHover?: (anchor: HTMLElement) => void
}) {
  const external = !!project.url
  return (
    <li className="cardItem" style={{ '--i': index } as CSSProperties}>
      <a
        className={`card${selected ? ' isActive' : ''}`}
        href={project.url ?? `#project-${project.id}`}
        onMouseEnter={(e) => onHover?.(e.currentTarget)}
        onFocus={(e) => onHover?.(e.currentTarget)}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {selected && <span className="showcaseSelected cardSelected">Selected</span>}
        <span className="cardThumb"><ProjectThumb project={project} /></span>
        <span className="cardText">
          <span className="cardTitle">{project.title}</span>
          <span className="cardDesc">{project.description}</span>
        </span>
        <span className="cardArrow" aria-hidden><ArrowIcon width={18} height={18} /></span>
        {external && <span className="srOnly"> (opens in a new tab)</span>}
      </a>
    </li>
  )
}