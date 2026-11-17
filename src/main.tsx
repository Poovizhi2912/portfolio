import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/caveat/400.css'
import '@fontsource-variable/inter/index.css'
import './lib/motion'
import './lib/theme'
import './styles/global.css'
import App from './App'
import { assets } from './config/assets'
import { prefetchAsset } from './lib/prefetch'
import { reportPreload } from './lib/preloadProgress'
import { installInteractions } from './anim/controller'
import { initAudio } from './audio/audio'

// Kick off the heavy download immediately: it overlaps with the 3D code chunk and canvas start-up.
const dataUrls = [assets.character, assets.bouquet, assets.lotus].flatMap((item) => (item.enabled ? [item.url] : []))
if (dataUrls.length === 0) reportPreload('data', 1)
else dataUrls.forEach((url) => { void prefetchAsset(url) })

installInteractions() // hover spiral + ground clicks + theme transition: none of it needs WebGL
void initAudio() // checks that the optional music file exists (HEAD request, no download)

/** The splash is in the HTML so it is up before this bundle runs. It leaves once the count reaches 100. */
function releasePreloader() {
  const el = document.getElementById('preloader')
  if (!el) return
  const go = () => {
    // Let the app paint underneath before the splash fades.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.classList.add('is-done')
        document.getElementById('root')?.removeAttribute('inert')
        let settled = false
        const done = () => {
          if (settled) return
          settled = true
          el.remove()
          document.documentElement.classList.remove('is-preloading')
        }
        el.addEventListener('transitionend', done, { once: true })
        window.setTimeout(done, 600)
      })
    })
  }
  if (document.documentElement.dataset.preloadSettled === '1') go()
  else document.addEventListener('preload-settled', go, { once: true })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

releasePreloader()
