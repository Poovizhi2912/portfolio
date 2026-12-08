import { Component, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { assets } from '../config/assets'
import { reportPreload } from '../lib/preloadProgress'
import { sceneStore } from '../lib/sceneState'
import { hasWebGL } from '../lib/webgl'

// The whole three.js stack is a separate chunk so the HTML content paints first.
const SceneCanvas = lazy(() =>
  import('../scene/SceneCanvas').then((mod) => {
    reportPreload('scene', 0.55)
    return mod
  }),
)

/** Any runtime 3D failure degrades to the static backdrop instead of taking the page down. */
class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(err: unknown) {
    console.warn('[portfolio] 3D scene disabled:', err)
    this.props.onError()
  }
  render() { return this.state.failed ? null : this.props.children }
}

/** True while the stage is on screen and the tab is visible: otherwise rendering is paused. */
function useActive(el: HTMLElement | null) {
  const [inView, setInView] = useState(true)
  const [visible, setVisible] = useState(() => !document.hidden)
  useEffect(() => {
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    const onVis = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis) }
  }, [el])
  return inView && visible
}

export function Stage() {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const supported = useMemo(hasWebGL, [])
  const state = sceneStore.use()
  const active = useActive(el)

  useEffect(() => { if (!supported) sceneStore.set((s) => ({ ...s, webgl: false })) }, [supported])

  useEffect(() => {
    if (!supported || !state.webgl) {
      reportPreload('scene', 1)
      return
    }
    const modelPending = assets.character.enabled && state.character === 'loading'
    reportPreload('scene', modelPending ? 0.3 : 1)
  }, [supported, state.webgl, state.character])

  const gl = supported && state.webgl
  const loading = gl && state.character === 'loading'
  const missing = gl && state.character === 'missing'
  useEffect(() => {
    console.log('contexdsdsdt menu prevented');

  }, [el]);

  return (
    <div ref={setEl} className={`stage${gl ? '' : ' noGL'}${gl && !loading ? ' ready' : ''}`} aria-hidden={gl ? true : undefined} >
      {/* Static backdrop: also the complete fallback when WebGL is unavailable or the scene fails. */}
      <div className="stageRing" />
      <div className="stageFloor" />

      {gl && el && (
        <SceneBoundary onError={() => sceneStore.set((s) => ({ ...s, webgl: false }))} >
          <Suspense fallback={null}>
            <div className="canvasWrap" ><SceneCanvas stage={el} active={active} /></div>
          </Suspense>
        </SceneBoundary>
      )}

      {loading && (
        <div className="stageStatus" role="status" aria-live="polite">
          <span className="stageBar"><i /></span>
          <span>Loading scene</span>
        </div>
      )}
      {missing && import.meta.env.DEV && (
        <div className="stageStatus devHint">
          <span>Add <code>public/models/character.glb</code> to show the character (see README)</span>
        </div>
      )}
    </div>
  )
}
