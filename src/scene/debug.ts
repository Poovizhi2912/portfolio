import { Vector3, type InstancedMesh } from 'three'
import type { RootState } from '@react-three/fiber'
import { qualityStore } from '../lib/quality'

/**
 * Dev-only tooling (never reached in production builds: every call site is behind import.meta.env.DEV).
 *
 * Mirrors a scene summary into `document.documentElement.dataset.sceneDebug` so automation can read it.
 */

const tmp = new Vector3()

export function writeSceneDebug(state: RootState) {
  const objs: string[] = []
  let petals: number[][] = []
  let ripples: number[][] = []
  state.scene.traverse((o) => {
    if ((o as { isInstancedMesh?: boolean }).isInstancedMesh) {
      const m = o as InstancedMesh
      petals = Array.from({ length: Math.min(m.count, 12) }, (_, i) => {
        const e = m.instanceMatrix.array
        return [+e[i * 16 + 12].toFixed(2), +e[i * 16 + 13].toFixed(2), +e[i * 16 + 14].toFixed(2)]
      })
      return
    }
    const sm = (o as { material?: { uniforms?: { uClicks?: { value: { x: number; y: number; z: number }[] } } } }).material
    if (sm?.uniforms?.uClicks) ripples = sm.uniforms.uClicks.value.filter((c) => c.z >= 0).map((c) => [+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(1)])
    o.getWorldPosition(tmp)
    objs.push(`${o.type}${(o as { isMesh?: boolean }).isMesh ? '*' : ''} w=(${tmp.x.toFixed(2)},${tmp.y.toFixed(2)},${tmp.z.toFixed(2)}) s=${o.scale.x.toFixed(2)} v=${o.visible ? 1 : 0}`)
  })
  document.documentElement.dataset.sceneDebug = JSON.stringify({
    quality: qualityStore.get().level,
    frameloop: state.frameloop,
    dpr: state.viewport.dpr,
    cam: state.camera.position.toArray().map((n) => +n.toFixed(2)),
    size: [state.size.width, state.size.height],
    calls: state.gl.info.render.calls,
    tris: state.gl.info.render.triangles,
    petals,
    ripples, // [worldX, worldZ, startSeconds] of live click ripples
    objs,
  })
}

export function installDevHooks(state: RootState) {
  writeSceneDebug(state)
  setInterval(() => writeSceneDebug(state), 700)
}
