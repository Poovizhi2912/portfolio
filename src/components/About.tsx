import { useState } from 'react'
import { site } from '../config/site'
import { ArrowIcon, CodeIcon, CubeIcon, ExternalLinkIcon, GithubIcon, LinkedinIcon, MailIcon, PaletteIcon } from './Icons'
import { ResumeModal } from './ResumeModal'

const icons = { code: CodeIcon, cube: CubeIcon, palette: PaletteIcon }

export function About() {
  const [resumeOpen, setResumeOpen] = useState(false)
  const mail = `mailto:${site.contact.email}?subject=${encodeURIComponent(site.contact.subject)}`
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <h2 id="about-title" className="display">About</h2>
      <p className="intro">{site.intro}</p>
      <ul className="skills">
        {site.skills.map((s) => {
          const Icon = icons[s.icon]
          return (
            <li key={s.title}>
              <Icon width={30} height={30} className="skillIcon" />
              <div>
                <h3>{s.title}</h3>
                <p>{s.detail}</p>
              </div>
            </li>
          )
        })}
      </ul>
      <hr className="rule" />
      <div id="contact" className="contactRow">
        <a className="touch" href={mail}>
          <span>Get in touch</span>
          <span className="touchArrow" aria-hidden><ArrowIcon width={18} height={18} /></span>
        </a>
        <button type="button" className="touch touch--outline" onClick={() => setResumeOpen(true)}>
          <span>View resume</span>
          <span className="touchIcon-resume" aria-hidden><ExternalLinkIcon width={18} height={18} /></span>
        </button>
      </div>
      <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} src={site.resumeUrl} />
      <ul className="socials" aria-label="Social links">
        <li><a href={site.socials.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)"><GithubIcon width={22} height={22} /></a></li>
        <li><a href={site.socials.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)"><LinkedinIcon width={22} height={22} /></a></li>
        <li><a href={mail} aria-label={`Email ${site.contact.email}`}><MailIcon width={22} height={22} /></a></li>
      </ul>
    </section>
  )
}