import { Suspense, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { CameraRig, FOV } from './CameraRig'
import { Character } from './Character'
import { installDevHooks } from './debug'
import { Ground } from './Ground'
import { Lights, SoftEnvironment } from './Lights'
import { Lotus } from './Lotus'
import { Meadow } from './Meadow'
import { PaletteProvider } from './LivePalette'
import { Petals } from './Petals'
import { Ring } from './Ring'
import { FrameDriver, PerfMonitor } from './Drivers'
import { attachPointer } from './pointer'
import { qualityStore } from '../lib/quality'
import { reportPreload } from '../lib/preloadProgress'
import { useReducedMotion } from '../lib/useMedia'

interface Props {
  /** The element whose bounds define pointer -> world mapping (the stage wrapper). */
  stage: HTMLElement
  /** False while the stage is off-screen or the tab is hidden. */
  active: boolean
}

export default function SceneCanvas({ stage, active }: Props) {
  const quality = qualityStore.use()
  const reduced = useReducedMotion()

  useEffect(() => attachPointer(stage), [stage])
  useEffect(() => { reportPreload('scene', 0.72) }, [])

  const continuous = active && !reduced && quality.fpsCap === 0
  const throttled = active && !reduced && quality.fpsCap > 0

  return (
    <Canvas
      flat // no tone mapping: keeps the character's authored colours
      dpr={[1, quality.maxDpr]}
      frameloop={continuous ? 'always' : 'demand'}
      gl={{ alpha: true, antialias: quality.level === 'high', powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 1.7, 8] }}
      resize={{ scroll: false, debounce: { scroll: 0, resize: 120 } }}
      onCreated={(state) => {
        state.gl.setClearColor(0x000000, 0)
        if (import.meta.env.DEV) installDevHooks(state)
      }}
      aria-hidden="true" // decorative: keep the 3D canvas out of the accessibility tree
      style={{ pointerEvents: 'none' }}
     
    >
      <PaletteProvider>
        <CameraRig />
        <Lights />
        {quality.level === 'high' && <SoftEnvironment />}
        <Ring />
        <Ground />
        <Meadow />
        <Suspense fallback={null}>
          <Character />
          <Lotus />
        </Suspense>
        <Petals />
        <FrameDriver active={throttled} fps={quality.fpsCap} />
        <PerfMonitor />
      </PaletteProvider>
    </Canvas>
  )
}
