import { requestThemeChange } from '../anim/controller'
import { site } from '../config/site'
import { themeStore } from '../lib/theme'
import { AudioControl } from './AudioControl'
import { MotionControl } from './MotionControl'
import { FlowerIcon, MoonIcon, SunIcon } from './Icons'

export function Header() {
  const dark = themeStore.use() === 'dark'
  return (
    <header className="header">
      <a className="brand" href="#top" aria-label={`${site.name} — back to top`}>
        <FlowerIcon className="brandFlower" />
        <span>{site.brand}</span>
      </a>
      {/* Plain anchors, visible only where the three columns stack (no tabs, no page switching). */}
      <nav className="miniNav" aria-label="Sections">
        <a href="#projects">Projects</a>
        <a href="#about">About</a>
        <a href="#contact">Contact</a>
      </nav>
      <div className="headTools">
        <MotionControl />
        <AudioControl />
        <button
          type="button"
          className="themeToggle"
          aria-pressed={dark}
          aria-label={dark ? 'Dark theme on. Switch to light theme' : 'Light theme on. Switch to dark theme'}
          onClick={() => requestThemeChange()}
        >
          {dark ? <MoonIcon width={20} height={20} /> : <SunIcon width={20} height={20} />}
        </button>
      </div>
    </header>
  )
}
