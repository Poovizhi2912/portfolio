import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  Color, DoubleSide, InstancedMesh, MathUtils, MeshLambertMaterial, Object3D, PlaneGeometry, type PerspectiveCamera,
} from 'three'
import { pointer, refreshStageRect, stageRect } from './pointer'
import { anim, syncAnimState } from '../anim/controller'
import { useLivePalette } from './LivePalette'
import { assets } from '../config/assets'
import { createCursor, createFx, createPetals, MAX_PETALS, stepPetals, updateCursor, type World } from './petalSim'
import { qualityStore } from '../lib/quality'
import { useCoarsePointer, useReducedMotion } from '../lib/useMedia'

/** A cupped, tapered petal: ~100 triangles, shared by every instance. */
function makePetalGeometry() {
  const g = new PlaneGeometry(1, 1, 4, 6)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2 // -1..1 across
    const v = p.getY(i) + 0.5 // 0..1 base -> tip
    const width = Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.08 + v * 0.9)), 0.7) // teardrop outline
    p.setX(i, u * width * 0.5 * 0.16)
    p.setY(i, (v - 0.4) * 0.26)
    p.setZ(i, u * u * 0.035 * width + v * v * 0.045) // cup + tip curl
  }
  g.computeVertexNormals()
  return g
}

const smooth = (a: number, b: number, x: number) => {
  const t = MathUtils.clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/**
 * Instanced petals: one geometry, one material, one draw call. All per-frame work happens on typed arrays
 * and Three.js matrices; React never re-renders for animation.
 */
export function Petals() {
  const mesh = useRef<InstancedMesh>(null)
  const live = useLivePalette()
  const reduced = useReducedMotion()
  const coarse = useCoarsePointer()
  const quality = qualityStore.use()
  const invalidate = useThree((s) => s.invalidate)

  const geometry = useMemo(makePetalGeometry, [])
  const material = useMemo(() => new MeshLambertMaterial({ side: DoubleSide }), [])
  const data = useMemo(() => createPetals(), [])
  const cursor = useMemo(createCursor, [])
  const dummy = useMemo(() => new Object3D(), [])
  const tint = useMemo(() => new Color(), [])
  const fx = useMemo(createFx, [])
  const t = useRef(0)
  const world = useRef<World>({ halfW: 1, halfH: 1, camY: 0, topY: 1 })

  useEffect(() => () => { geometry.dispose(); material.dispose() }, [geometry, material])

  // Subtle per-instance colour variation on top of the themed material colour.
  useEffect(() => {
    const m = mesh.current
    if (!m) return
    for (let i = 0; i < MAX_PETALS; i++) {
      const l = 0.86 + Math.random() * 0.14
      tint.setRGB(l, l * (0.92 + Math.random() * 0.08), l * (0.94 + Math.random() * 0.06))
      m.setColorAt(i, tint)
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [tint])

  useEffect(() => {
    if (mesh.current) mesh.current.count = Math.min(MAX_PETALS, quality.petals)
    data.placed = false
    invalidate()
  }, [quality.petals, data, invalidate])

  useFrame((state, rawDelta) => {
    const m = mesh.current
    if (!m) return
    const cam = state.camera as PerspectiveCamera
    const dt = Math.min(rawDelta, 1 / 20) // frame-rate independent, and stable after tab switches
    const halfH = Math.tan((cam.fov * Math.PI) / 360) * Math.abs(cam.position.z)
    const w = world.current
    w.halfH = halfH
    w.halfW = halfH * (state.size.width / state.size.height)
    w.camY = cam.position.y
    w.topY = cam.position.y + halfH + 0.3

    material.color.copy(live.petal)
    material.emissive.copy(live.petalEmissive)
    material.emissiveIntensity = live.petalEmissiveIntensity

    const animate = !reduced
    if (animate) t.current += dt

    // Cursor in world space on the z = 0 plane (the camera looks straight down -z, so this is exact).
    let tx = 0, ty = 0, active = false
    if (animate) {
      if (coarse) {
        // Touch: no cursor, so drive a slow virtual breeze along a lissajous path.
        tx = Math.sin(t.current * 0.33) * w.halfW * 0.55
        ty = w.camY + Math.sin(t.current * 0.47 + 1.3) * w.halfH * 0.35
        active = true
      } else if (pointer.inside) {
        tx = pointer.x * w.halfW
        ty = w.camY + pointer.y * w.halfH
        active = true
      }
    }
    // Animation state (hover spiral / theme tornado envelopes) comes from the central controller.
    refreshStageRect()
    const eff = animate ? anim : null
    fx.spiral = eff ? eff.spiral : 0
    fx.tornado = eff ? eff.tornado : 0
    fx.disperse = eff ? eff.disperse : 0
    fx.hoverOn = !!eff && eff.hoverActive && !eff.busy
    fx.hoverX = ((anim.hoverX - stageRect.l) / stageRect.w * 2 - 1) * w.halfW
    fx.hoverY = w.camY - ((anim.hoverY - stageRect.t) / stageRect.h * 2 - 1) * w.halfH
    fx.centerX = 0
    fx.centerY = assets.character.height * 0.5
    fx.height = assets.character.height
    let used = Math.min(MAX_PETALS, quality.petals)
    if (animate || !data.placed) {
      updateCursor(cursor, tx, ty, active, dt)
      used = stepPetals(data, Math.min(MAX_PETALS, quality.petals), animate ? Math.min(MAX_PETALS - quality.petals, quality.tornadoExtra) : 0, t.current, animate ? dt : 0, w, cursor, active, fx)
    }
    m.count = used
    anim.cursorSpeed = Math.hypot(cursor.vx, cursor.vy)
    anim.cursorVx = cursor.vx
    anim.cursorVy = cursor.vy
    syncAnimState()

    const { pos, rot, scale, alive, cap, vel } = data
    const tor = fx.tornado
    for (let i = 0; i < m.count; i++) {
      const i3 = i * 3
      const y = pos[i3 + 1]
      // Fade by scale near spawn and floor edges so recycling never pops.
      const c = cap[i]
      const edge0 = smooth(-0.15, 0.55, y) * smooth(w.topY, w.topY - 0.7, y)
      const edge = edge0 + (1 - edge0) * c // captured petals are never faded out by the spawn/floor edges
      dummy.position.set(pos[i3], y, pos[i3 + 2])
      dummy.rotation.set(rot[i3], rot[i3 + 1], rot[i3 + 2])
      const sc = scale[i] * (0.15 + 0.85 * edge) * alive[i] * (1 + tor * 0.9) // petals swell as the tornado builds
      // directional softness in the tornado: petals streak slightly along their length with speed (no post-processing)
      const streak = tor > 0.05 && quality.level === 'high' ? 1 + tor * Math.min(1.1, Math.hypot(vel[i3], vel[i3 + 1], vel[i3 + 2]) * 0.16) : 1
      dummy.scale.set(sc, sc * streak, sc)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[geometry, material, MAX_PETALS]} frustumCulled={false} renderOrder={3} />
}
