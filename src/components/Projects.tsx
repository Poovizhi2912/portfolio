import type { MouseEvent } from 'react'
import { projects, site } from '../config/site'
import { openShowcase } from '../lib/viewMode'
import { ArrowIcon } from './Icons'
import { ProjectCard } from './ProjectCard'
import { ProjectHoverPopup } from './ProjectHoverPopup'

export function Projects() {
  const all = site.allProjectsUrl
  const onViewAll = (e: MouseEvent<HTMLAnchorElement>) => {
    if (all) return
    e.preventDefault()
    openShowcase()
  }
  return (
    <section id="projects" className="projects" aria-labelledby="projects-title">
      <h2 id="projects-title" className="display">
        Projects
      </h2>
      <ProjectHoverPopup className="projectsBody">
        {(api) => (
          <ul className="cardList">
            {projects.map((p, i) => (
              <ProjectCard
                key={p.id}
                project={p}
                index={i}
                selected={api.isActive(p.id)}
                onHover={(el) => api.onEnter(p.id, el)}
              />
            ))}
          </ul>
        )}
      </ProjectHoverPopup>
      <a
        className="viewAll"
        href={all ?? '#'}
        onClick={onViewAll}
        {...(all ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        View all projects
        <span className="touchArrow" aria-hidden><ArrowIcon width={18} height={18} /></span>
      </a>
    </section>
  )
}