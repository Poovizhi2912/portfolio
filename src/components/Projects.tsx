import { projects,  } from '../config/site'
// import {  site } from '../config/site'
// import { ArrowIcon } from './Icons'
import { ProjectCard } from './ProjectCard'

export function Projects() {
  // const all = site.allProjectsUrl
  return (
    <section id="projects" className="projects" aria-labelledby="projects-title">
      <h2 id="projects-title" className="display">
        Projects
      </h2>
      <ul className="cardList">
        {projects.map((p, i) => <ProjectCard key={p.id} project={p} index={i} />)}
      </ul>
      {/* <a
        className="viewAll"
        href={all ?? '#projects'}
        {...(all ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        View all projects
        <span className="touchArrow" aria-hidden><ArrowIcon width={18} height={18} /></span>
      </a> */}
    </section>
  )
}