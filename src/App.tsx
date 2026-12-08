import { Preloader } from './components/Preloader'
import { About } from './components/About'
import { CornerBlooms } from './components/CornerBlooms'
import { Header } from './components/Header'
import { Projects } from './components/Projects'
import { Showcase } from './components/Showcase'
import { Stage } from './components/Stage'
import { StageOrbits } from './components/StageOrbits'
import { site } from './config/site'
import { viewModeStore } from './lib/viewMode'
import "./styles/main.scss";

export default function App() {
  const showcaseOpen = viewModeStore.use() === 'showcase'

  return (
    <>
      <Preloader />
      <div className="sky" aria-hidden />
      {/* Soft twilight wash that fades in behind the petal tornado while the theme flips (pure CSS, works without WebGL). */}
      <div className="veil" aria-hidden />
      <div id="announce" className="srOnly" role="status" aria-live="polite" />
      <a className="skip" href="#projects">Skip to content</a>
      <main id="top">
        <div className="hero">
          <Stage />
          <StageOrbits />
          <CornerBlooms />
          <Header />
          <Projects />
          <p className="script" aria-hidden>{site.tagline}</p>
          <About />
        </div>
        {showcaseOpen && <Showcase expanded />}
      </main>
    </>
  )
}