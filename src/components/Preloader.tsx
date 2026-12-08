import { useEffect, useState, useSyncExternalStore } from 'react'
import { site } from '../config/site'
import {
  finishPreloadShell,
  getPreloadFillScale,
  getPreloadSnapshot,
  startPreloadController,
  subscribePreload,
  whenPreloadSettled,
} from '../lib/preloadProgress'
import '../styles/preloader.scss'

startPreloadController()

function usePreloadPercent() {
  return useSyncExternalStore(subscribePreload, getPreloadSnapshot, () => 0)
}

function usePreloadFillScale() {
  return useSyncExternalStore(subscribePreload, getPreloadFillScale, () => 0)
}

export function Preloader() {
  const percent = usePreloadPercent()
  const fillScale = usePreloadFillScale()
  const [fading, setFading] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => whenPreloadSettled(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFading(true))
    })
  }), [])

  useEffect(() => {
    if (!fading) return
    const el = document.getElementById('preloader')
    if (!el) {
      finishPreloadShell()
      setGone(true)
      return
    }
    let done = false
    const remove = () => {
      if (done) return
      done = true
      finishPreloadShell()
      setGone(true)
    }
    el.addEventListener('transitionend', remove, { once: true })
    window.setTimeout(remove, 600)
  }, [fading])

  if (gone) return null

  return (
    <div
      id="preloader"
      className={fading ? 'is-done' : undefined}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={`Loading ${site.name}`}
    >
      <div className="pl-lockup">
        <div className="pl-flower" aria-hidden>
          <span /><span /><span /><span /><span />
          <i />
        </div>
        <p className="pl-name">{site.name}</p>
        <p className="pl-kicker">LOADING</p>
        <div className="pl-track" aria-hidden>
          <span className="pl-fill" style={{ transform: `scaleX(${fillScale})` }} />
        </div>
        <p className="pl-pct">{percent}%</p>
      </div>
    </div>
  )
}