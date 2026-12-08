import { Preloader } from './components/Preloader'
import { About } from './components/About'
import { CornerBlooms } from './components/CornerBlooms'
import { Header } from './components/Header'
import { Projects } from './components/Projects'
import { Showcase } from './components/Showcase'
import { Stage } from './components/Stage'
import { site } from './config/site'
import "./styles/main.scss";

export default function App() {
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
          <CornerBlooms />
          <Header />
          <Projects />
          <p className="script" aria-hidden>{site.tagline}</p>
          <About />
        </div>
        {/* <Showcase /> */}
      </main>
    </>
  )
}
