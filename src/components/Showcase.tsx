import type { CSSProperties } from 'react'
import { credits, projects } from '../config/site'
import { closeShowcase } from '../lib/viewMode'
import { ArrowIcon } from './Icons'
import { ProjectThumb } from './ProjectThumb'

/**
 * Project grid (`#project-{id}` anchors). Use `expanded` when opened via View all projects.
 */
export function Showcase({ expanded = false }: { expanded?: boolean }) {
  const body = (
    <>
      <section
        id="showcase"
        className={`showcase${expanded ? ' showcase--expanded' : ''}`}
        aria-labelledby="showcase-title"
      >
        <div className="showcaseHead">
          <h2 id="showcase-title" className="eyebrow">All projects</h2>
          {expanded && (
            <button type="button" className="showcaseBack" onClick={closeShowcase}>
              ← Back to projects
            </button>
          )}
        </div>
        <ul
          className="showGrid"
          style={{ '--show-count': projects.length } as CSSProperties}
        >
          {projects.map((p) => (
            <li key={p.id} id={`project-${p.id}`}>
              <div className="showThumb"><ProjectThumb project={p} /></div>
              <h3>{p.title}</h3>
              <p>{p.subtitle ?? p.description}</p>
              {p.url && (
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="showLink">
                  Visit project <ArrowIcon width={14} height={14} />
                  <span className="srOnly"> (opens in a new tab)</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>
      <footer className={`footer${expanded ? ' showcaseFooter' : ''}`}>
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

  if (expanded) {
    return <div className="showcaseWrap showcaseWrap--expanded">{body}</div>
  }
  return body
}