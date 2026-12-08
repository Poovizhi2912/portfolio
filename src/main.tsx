import './lib/bootstrapTheme'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/caveat/400.css'
import '@fontsource-variable/inter/index.css'
import './lib/motion'
import './lib/theme'
import './styles/main.scss'
import App from './App'
import { assets } from './config/assets'
import { prefetchAsset } from './lib/prefetch'
import { reportPreload } from './lib/preloadProgress'
import { installInteractions } from './anim/controller'
import { initAudio } from './audio/audio'
import { initViewMode } from './lib/viewMode'

const dataUrls = [assets.character, assets.bouquet, assets.lotus].flatMap((item) => (item.enabled ? [item.url] : []))
if (dataUrls.length === 0) reportPreload('data', 1)
else dataUrls.forEach((url) => { void prefetchAsset(url) })

installInteractions()
initViewMode()
void initAudio()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)