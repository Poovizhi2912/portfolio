import { projects, site } from '../config/site'
import { ArrowIcon } from './Icons'
import { ProjectCard } from './ProjectCard'

export function Projects() {
  const all = site.allProjectsUrl
  return (
    <section id="projects" className="projects" aria-labelledby="projects-title">
      <p className="sectionNo"><span>01</span></p>
      <h2 id="projects-title" className="display">
        Projects <sup aria-label={`${projects.length} projects`}>{String(projects.length).padStart(2, '0')}</sup>
      </h2>
      <ul className="cardList">
        {projects.map((p, i) => <ProjectCard key={p.id} project={p} index={i} />)}
      </ul>
      <a
        className="viewAll"
        href={all ?? '#showcase'}
        {...(all ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        View all projects <ArrowIcon width={14} height={14} />
      </a>
    </section>
  )
}
