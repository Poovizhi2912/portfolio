import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AnimationMixer, Box3, Bone, Euler, Group, MathUtils, Mesh, Object3D, Quaternion, SkinnedMesh, Vector3,
} from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { assets } from '../config/assets'
import { createCharUniforms, patchCharacterMaterial } from './charTheme'
import { anim } from '../anim/controller'
import { qualityStore } from '../lib/quality'
import { useLivePalette } from './LivePalette'
import { pointer } from './pointer'
import { useModel } from './useModel'
import { sceneStore } from '../lib/sceneState'
import { useCalmMotion, useReducedMotion } from '../lib/useMedia'

/** Uniformly scale to `height`, centre on x/z and put the feet on y = 0. Never stretches. */
function fit(root: Object3D, height: number) {
  root.updateMatrixWorld(true)
  const box = new Box3().setFromObject(root)
  const size = box.getSize(new Vector3())
  const center = box.getCenter(new Vector3())
  const holder = new Group()
  root.position.set(-center.x, -box.min.y, -center.z)
  holder.add(root)
  holder.scale.setScalar(height / Math.max(size.y, 1e-6))
  holder.traverse((o) => {
    if ((o as SkinnedMesh).isSkinnedMesh) o.frustumCulled = false // bind-pose bounds are unreliable
    if ((o as Mesh).isMesh) {
      const mats = Array.isArray((o as Mesh).material) ? ((o as Mesh).material as import('three').Material[]) : [(o as Mesh).material as import('three').Material]
      mats.forEach((m) => { m.needsUpdate = true })
    }
  })
  return holder
}

function findHead(root: Object3D): Bone | null {
  let found: Bone | null = null
  root.traverse((o) => {
    if (found || !(o as Bone).isBone) return
    const n = o.name.toLowerCase()
    if (/(^|[_.:\s-])head$/.test(n) || n === 'head') found = o as Bone
  })
  return found
}

const _q = new Quaternion()
const _e = new Euler()

/**
 * The hero model. Optional bouquet GLB is attached in the character's local space (so it sways with her).
 * Motion is limited to safe object-level transforms plus a tiny additive head turn if the rig has a head bone;
 * if the file ships with animation clips, the idle/first clip is played instead.
 */
export function Character() {
  const reduced = useReducedMotion()
  const calm = useCalmMotion()
  const invalidate = useThree((s) => s.invalidate)
  const cfg = assets.character
  const bq = assets.bouquet

  const live = useLivePalette()
  const model = useModel(cfg.url, cfg.enabled)
  const bouquet = useModel(bq.url, bq.enabled && cfg.enabled)

  useEffect(() => {
    sceneStore.set((s) => ({ ...s, character: model.status }))
    invalidate()
  }, [model.status, invalidate])

  const rig = useMemo(() => (model.gltf ? buildRig(model.gltf, cfg.height, cfg.rotationY) : null), [model.gltf, cfg.height, cfg.rotationY])
  const bouquetObj = useMemo(
    () => (bouquet.gltf ? buildBouquet(bouquet.gltf, bq.height, bq.rotation) : null),
    [bouquet.gltf, bq.height, bq.rotation],
  )

  const idle = useRef<Group>(null)
  const bouquetGroup = useRef<Group>(null)
  const look = useRef({ x: 0, y: 0 })
  // Damped springs that drive hair / skirt: state = position + velocity of the 'wind' each part leans toward.
  const sp = useRef({ hx: 0, hy: 0, hvx: 0, hvy: 0, cx: 0, cy: 0, cvx: 0, cvy: 0, lookPrev: 0 })

  useEffect(() => {
    if (!rig?.mixer) return
    if (reduced) rig.mixer.update(0)
    invalidate()
  }, [rig, reduced, invalidate])

  useFrame((state, rawDelta) => {
    const g = idle.current
    if (!g || !rig) return
    const dt = Math.min(rawDelta, 1 / 20)
    const t = state.clock.elapsedTime
    const animate = !reduced

    const u = rig.uniforms
    u.uTint.value.copy(live.charTint)
    u.uBlue.value = live.blue
    if (rig.mixer && animate) rig.mixer.update(dt)

    // Soft attention toward the cursor (clamped, heavily smoothed).
    const tx = animate && pointer.inside ? MathUtils.clamp(pointer.x, -1, 1) : 0
    const ty = animate && pointer.inside ? MathUtils.clamp(pointer.y, -1, 1) : 0
    const k = 1 - Math.exp(-dt * 2.2)
    look.current.x += (tx - look.current.x) * k
    look.current.y += (ty - look.current.y) * k

    // ── secondary motion drivers: autonomous breeze + pointer + spiral wind, through damped springs ──────────────
    {
      const q = qualityStore.get()
      const S = sp.current
      const h = Math.min(dt, 1 / 30)
      const spiralWind = anim.spiral * 0.5 + anim.tornado * 0.9
      const a = t * (1.6 + 2 * anim.tornado)
      const lookV = (look.current.x - S.lookPrev) / Math.max(h, 1e-3)
      S.lookPrev = look.current.x
      // environmental breeze (sum of slow incommensurate waves) + cursor breeze direction + inertia of the body turning
      const gx = Math.sin(t * 0.37) * 0.42 + Math.sin(t * 0.83 + 1.7) * 0.22 + Math.sin(t * 1.9) * 0.07
      const gz = Math.cos(t * 0.29 + 0.6) * 0.28 + Math.sin(t * 1.1) * 0.06
      const px = MathUtils.clamp(anim.cursorVx, -14, 14) * 0.03 - lookV * 0.12
      const pz = MathUtils.clamp(anim.cursorVy, -14, 14) * 0.012
      const wx = animate ? gx + px + Math.cos(a) * spiralWind : 0
      const wz = animate ? gz + pz + Math.sin(a) * spiralWind : 0
      // hair: softer (underdamped, a little overshoot); cloth: heavier and better damped
      S.hvx += (16 * (wx - S.hx) - 3.0 * S.hvx) * h; S.hvy += (16 * (wz - S.hy) - 3.0 * S.hvy) * h
      S.hx = MathUtils.clamp(S.hx + S.hvx * h, -1.4, 1.4); S.hy = MathUtils.clamp(S.hy + S.hvy * h, -1.4, 1.4)
      S.cvx += (24 * (wx * 0.8 - S.cx) - 7.0 * S.cvx) * h; S.cvy += (24 * (wz * 0.8 - S.cy) - 7.0 * S.cvy) * h
      S.cx = MathUtils.clamp(S.cx + S.cvx * h, -1.2, 1.2); S.cy = MathUtils.clamp(S.cy + S.cvy * h, -1.2, 1.2)
      u.uHair.value.set(S.hx, S.hy)
      u.uCloth.value.set(S.cx, S.cy)
      u.uTime.value = t
      u.uAmp.value = animate ? (calm ? 0.6 : 1) : 0
      u.uDetail.value = q.clothDetail
    }

    if (animate) {
      const breath = Math.sin(t * 1.35)
      g.scale.set(1 - breath * 0.0012, 1 + breath * 0.0035, 1 - breath * 0.0012)
      g.rotation.z = Math.sin(t * 0.55) * 0.008
      g.rotation.y = look.current.x * 0.09
      g.rotation.x = Math.sin(t * 0.7 + 1) * 0.004
      g.position.y = Math.sin(t * 1.35) * 0.004
      if (bouquetGroup.current) {
        bouquetGroup.current.rotation.z = Math.sin(t * 1.1 + 0.6) * 0.035
        bouquetGroup.current.rotation.x = Math.sin(t * 0.9) * 0.02
      }
    }

    if (rig.head) {
      if (!rig.mixer) rig.head.quaternion.copy(rig.headBase)
      if (animate) {
        _e.set(-look.current.y * 0.12, look.current.x * 0.22, 0)
        rig.head.quaternion.multiply(_q.setFromEuler(_e))
      }
    }
  })

  if (!rig) return null
  return (
    <group ref={idle}>
      <primitive object={rig.holder} />
      {bouquetObj && (
        <group
          ref={bouquetGroup}
          position={[bq.anchor[0] * cfg.height, bq.anchor[1] * cfg.height, bq.anchor[2] * cfg.height]}
        >
          <primitive object={bouquetObj} />
        </group>
      )}
    </group>
  )
}

/**
 * fit() re-parents the glTF root, so it must run once per model. React StrictMode (dev) invokes useMemo
 * callbacks twice; caching per GLTF object keeps the result stable and the scene graph intact.
 */
const rigCache = new WeakMap<GLTF, ReturnType<typeof makeRig>>()
const bouquetCache = new WeakMap<GLTF, Group>()

function buildRig(gltf: GLTF, height: number, rotationY: number) {
  let rig = rigCache.get(gltf)
  if (!rig) { rig = makeRig(gltf, height, rotationY); rigCache.set(gltf, rig) }
  return rig
}

function buildBouquet(gltf: GLTF, height: number, rotation: readonly [number, number, number]) {
  let h = bouquetCache.get(gltf)
  if (!h) {
    h = fit(gltf.scene, height)
    // fit() puts the base on y=0; recentre vertically so `anchor` marks the bouquet's middle.
    h.children[0].position.y -= height / h.scale.x / 2
    h.rotation.set(rotation[0], rotation[1], rotation[2])
    bouquetCache.set(gltf, h)
  }
  return h
}

function makeRig(gltf: GLTF, height: number, rotationY: number) {
  const holder = fit(gltf.scene, height)
  const offset = assets.character.offset
  holder.position.set(...offset)
  holder.rotation.y = rotationY
  let mixer: AnimationMixer | null = null
  if (gltf.animations.length > 0) {
    mixer = new AnimationMixer(gltf.scene)
    const clip = gltf.animations.find((c) => /idle|breath|stand/i.test(c.name)) ?? gltf.animations[0]
    mixer.clipAction(clip).play()
  }
  const head = findHead(gltf.scene)
  const uniforms = createCharUniforms()
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('weights')) uniforms.uDebug.value = 1 // dev: visualise sway weights (R hair, G skirt, B ribbon)
  const patched = new Set<import('three').Material>()
  holder.traverse((o) => {
    if (!(o as Mesh).isMesh) return
    const m = (o as Mesh).material
    for (const mat of Array.isArray(m) ? m : [m]) {
      if (!patched.has(mat)) { patched.add(mat); patchCharacterMaterial(mat, uniforms) }
    }
  })
  return { holder, mixer, head, headBase: head ? head.quaternion.clone() : new Quaternion(), uniforms }
}
