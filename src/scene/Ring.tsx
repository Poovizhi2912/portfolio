import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RingGeometry, type Mesh, type MeshBasicMaterial, type PerspectiveCamera } from 'three'
import { useLivePalette } from './LivePalette'
import { useReducedMotion } from '../lib/useMedia'

/** The thin circular outline behind the character, plus a faint arc that slowly travels around it. */
export function Ring() {
  const live = useLivePalette()
  const reduced = useReducedMotion()
  const base = useRef<Mesh>(null)
  const arc = useRef<Mesh>(null)
  const group = useRef<import('three').Group>(null)
  const size = useThree((s) => s.size)
  const baseGeo = useMemo(() => new RingGeometry(0.994, 1, 160), [])
  const arcGeo = useMemo(() => new RingGeometry(0.99, 1.004, 48, 1, 0, 1.1), [])

  useFrame((state, delta) => {
    const cam = state.camera as PerspectiveCamera
    const halfH = Math.tan((cam.fov * Math.PI) / 360) * cam.position.z
    const visH = halfH * 2
    const r = visH * 0.255
    const g = group.current!
    g.scale.setScalar(r)
    g.position.set(visH * (size.width / size.height) * 0.0 + 0.1, cam.position.y + (0.5 - 0.43) * visH, -1.4)
    ;(base.current!.material as MeshBasicMaterial).color.copy(live.ring)
    ;(base.current!.material as MeshBasicMaterial).opacity = live.ringOpacity * 0.55
    ;(arc.current!.material as MeshBasicMaterial).color.copy(live.ring)
    ;(arc.current!.material as MeshBasicMaterial).opacity = live.ringOpacity
    if (!reduced) arc.current!.rotation.z -= Math.min(delta, 0.05) * 0.12
  })

  return (
    <group ref={group} renderOrder={0}>
      <mesh ref={base} geometry={baseGeo}><meshBasicMaterial transparent depthWrite={false} /></mesh>
      <mesh ref={arc} geometry={arcGeo}><meshBasicMaterial transparent depthWrite={false} /></mesh>
    </group>
  )
}
