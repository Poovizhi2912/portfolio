import { credits, projects } from '../config/site'
import { ArrowIcon } from './Icons'
import { ProjectThumb } from './ProjectThumb'

/** Optional "view all" target on the same page (no tabs). Also the anchor target for cards without a URL. */
export function Showcase() {
  return (
    <>
      <section id="showcase" className="showcase" aria-labelledby="showcase-title">
        <h2 id="showcase-title" className="eyebrow">All projects</h2>
        <ul className="showGrid">
          {projects.map((p) => (
            <li key={p.id} id={`project-${p.id}`}>
              <div className="showThumb"><ProjectThumb project={p} /></div>
              <h3>{p.title}</h3>
              <p>{p.description}</p>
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
      <footer className="footer">
        <p>© {new Date().getFullYear()} Poovizhi</p>
        <ul>
          {credits.map((c) => (
            <li key={c.url}><a href={c.url} target="_blank" rel="noopener noreferrer">{c.label}</a></li>
          ))}
        </ul>
      </footer>
    </>
  )
}
