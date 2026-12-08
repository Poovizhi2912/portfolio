import type { CSSProperties } from 'react'
import { credits, projects } from '../config/site'
import { closeShowcase } from '../lib/viewMode'
import { ArrowIcon } from './Icons'
import { ProjectHoverPopup, type ProjectHoverApi } from './ProjectHoverPopup'
import { ProjectThumb } from './ProjectThumb'

/**
 * Project grid (`#project-{id}` anchors). Use `expanded` when opened via View all projects.
 */
export function Showcase({ expanded = false }: { expanded?: boolean }) {
  const grid = (hover?: ProjectHoverApi) => (
    <ul
      className="showGrid"
      style={{ '--show-count': projects.length } as CSSProperties}
    >
      {projects.map((p) => {
        const active = hover?.isActive(p.id) ?? false
        return (
          <li
            key={p.id}
            id={`project-${p.id}`}
            className={active ? 'isHover' : undefined}
            onMouseEnter={hover ? (e) => hover.onEnter(p.id, e.currentTarget) : undefined}
            onFocus={hover ? (e) => hover.onEnter(p.id, e.currentTarget) : undefined}
            tabIndex={hover ? 0 : undefined}
          >
            {active && <span className="showcaseSelected">Selected</span>}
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
        )
      })}
    </ul>
  )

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
        {expanded ? (
          <ProjectHoverPopup className="showcaseBody showcaseBody--grid" onBack={closeShowcase}>
            {(api) => grid(api)}
          </ProjectHoverPopup>
        ) : (
          grid()
        )}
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