import { useState } from 'react'
import { credits, projects } from '../config/site'
import { ProjectDetailCard } from './ProjectDetailCard'
import { ProjectThumb } from './ProjectThumb'

export function Showcase() {
  const [activeId, setActiveId] = useState(projects[0]?.id ?? '')
  const activeIndex = Math.max(0, projects.findIndex((p) => p.id === activeId))
  const active = projects[activeIndex]

  return (
    <>
      <section id="showcase" className="showcase" aria-labelledby="showcase-title">
        <h2 id="showcase-title" className="eyebrow">All projects</h2>

        <div className="showcaseBody">
          <ul
            className="showcaseList"
            onMouseLeave={() => setActiveId(projects[0]?.id ?? '')}
          >
            {projects.map((p) => {
              const selected = p.id === activeId
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className={`showcaseRow${selected ? ' isActive' : ''}`}
                    onMouseEnter={() => setActiveId(p.id)}
                    onFocus={() => setActiveId(p.id)}
                  >
                    <span className="showcaseRowThumb">
                      <ProjectThumb project={p} />
                    </span>
                    <span className="showcaseRowText">
                      <span className="showcaseRowTitle">{p.title}</span>
                      <span className="showcaseRowDesc">{p.subtitle ?? p.description}</span>
                    </span>
                    {selected && <span className="showcaseSelected">Selected</span>}
                  </button>
                </li>
              )
            })}
          </ul>

          <ProjectDetailCard project={active} index={activeIndex} total={projects.length} />
        </div>
      </section>

      <footer className="footer showcaseFooter">
        <p>© {new Date().getFullYear()} Poovizhi</p>
        <ul>
          {credits.map((c) => (
            <li key={c.url}>
              <a href={c.url} target="_blank" rel="noopener noreferrer">{c.label}</a>
            </li>
          ))}
        </ul>
      </footer>
    </>
  )
}