import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PerspectiveCamera,
  Plane, Raycaster, ShaderMaterial, Vector2, Vector3,
} from 'three'
import { useLivePalette } from './LivePalette'
import { pointer } from './pointer'
import { CLICK_SLOTS, DISC, WRAP, clickSlots } from './field'
import { anim } from '../anim/controller'
import { qualityStore } from '../lib/quality'
import { useReducedMotion } from '../lib/useMedia'

/**
 * The round grass field that starts at the character's feet, in the same palette as the petals: pastel mint blades in the
 * light theme, deep sea-blue ones at night, dotted with little flowers in the petal colour. Two instanced meshes (blades,
 * flowers) = two draw calls. All motion is in the vertex shader (no per-blade JS): a travelling breeze, blades leaning away
 * from the cursor, a shock wave when the ground is clicked, and a gale during the petal tornado. The blades are shortest at
 * the feet and shrink and thin out toward the rim, so the field fades away in a circle.
 */
const MAX_BLADES = 3200
const MAX_FLOWERS = 170

function mulberry(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** Instance data: root x/z + height, and four randoms (phase, width, colour, yaw). Prefixes stay evenly spread, so lower counts look right. */
function seedMeadow() {
  const r = mulberry(20240611)
  const root = new Float32Array(MAX_BLADES * 3)
  const rnd = new Float32Array(MAX_BLADES * 4)
  let n = 0
  while (n < MAX_BLADES) {
    // uniform over the disc, starting right at the feet; thinning toward the rim gives the round fade
    const th = r() * Math.PI * 2
    const f = Math.sqrt(r()) // fraction of the radius
    if (r() > 1 - sstep(0.55, 1.0, f)) continue
    const x = DISC.cx + DISC.r * f * Math.cos(th)
    const z = DISC.cz + DISC.r * f * Math.sin(th)
    root[n * 3] = x; root[n * 3 + 1] = z; root[n * 3 + 2] = 0.13 + r() * 0.2
    rnd[n * 4] = r(); rnd[n * 4 + 1] = 0.7 + r() * 0.6; rnd[n * 4 + 2] = r(); rnd[n * 4 + 3] = r() * Math.PI * 2
    n++
  }
  return { root, rnd }
}

/** A tapered blade: 3 quads + a tip triangle (7 triangles). x in -1..1 across, y 0..1 up. */
function bladeGeometry() {
  const g = new BufferGeometry()
  const pos = [-1, 0, 0, 1, 0, 0, -0.78, 0.34, 0, 0.78, 0.34, 0, -0.5, 0.67, 0, 0.5, 0.67, 0, 0, 1, 0]
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6])
  return g
}

/** Five cupped petals fanned around a centre (40 triangles). aT is 0 at the centre and 1 at the petal tips. */
function flowerGeometry() {
  const pos: number[] = []
  const t: number[] = []
  const SEG = 8
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2
    const ca = Math.cos(a), sa = Math.sin(a)
    const pt = (phi: number) => {
      const lx = 0.5 + 0.5 * Math.cos(phi), lz = 0.3 * Math.sin(phi)
      const d = Math.hypot(lx, lz)
      return { x: lx * ca - lz * sa, y: 0.18 * d * d, z: lx * sa + lz * ca, t: Math.min(1, d) }
    }
    for (let j = 0; j < SEG; j++) {
      const p0 = pt((j / SEG) * Math.PI * 2), p1 = pt(((j + 1) / SEG) * Math.PI * 2)
      pos.push(0, 0, 0, p0.x, p0.y, p0.z, p1.x, p1.y, p1.z)
      t.push(0, p0.t, p1.t)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('aT', new BufferAttribute(new Float32Array(t), 1))
  return g
}

/** Radial profile of the field: 0 at the feet, 1 at the rim. Blades are short at the feet, tallest mid-field, and shrink away at the rim. */
const DISC_GLSL = `
  const vec2 DISC_C = vec2(${DISC.cx.toFixed(3)}, ${DISC.cz.toFixed(3)});
  const float DISC_R = ${DISC.r.toFixed(3)};
  float discHeight(vec2 root) {
    float rr = length(root - DISC_C) / DISC_R;
    return (0.4 + 0.6 * smoothstep(0.05, 0.5, rr)) * (1.0 - smoothstep(0.7, 1.0, rr));
  }
`

/** Shared by blades and flowers so a flower always rides its stem. Returns the lean (world xz) at a root. */
const BEND_GLSL = /* glsl */ `
  #define NCLICK ${CLICK_SLOTS}
  uniform float uTime; uniform float uNow; uniform float uWind; uniform float uPush; uniform vec2 uPointer;
  uniform vec4 uClicks[NCLICK];

  vec2 leanAt(vec2 root, float ph) {
    float t = uTime;
    float gust = 0.5 + 0.5 * sin(t * 0.45 + root.x * 0.18);
    float w = sin(t * 1.25 + root.x * 0.55 + root.y * 0.35 + ph * 6.2831) * 0.5
            + sin(t * 2.6 + root.x * 1.2 - root.y * 0.8 + ph * 3.0) * 0.22;
    vec2 b = vec2(0.93, 0.34) * ((w * 0.32 + 0.10 + gust * 0.12) * (1.0 + uWind));
    vec2 d = root - uPointer; float dl = dot(d, d);
    b += d / (sqrt(dl) + 0.25) * (0.9 * uPush * exp(-dl * 0.9));          // blades lean away from the cursor
    for (int i = 0; i < NCLICK; i++) {                                    // a shock wave rolls out from each click
      vec4 c = uClicks[i];
      float age = uNow - c.z;
      if (c.z < 0.0 || age < 0.0 || age > 2.6) continue;
      vec2 dd = root - c.xy; float dist = length(dd);
      float x = dist - age * 1.8;
      b += dd / (dist + 0.05) * (0.75 * c.w * exp(-x * x * 4.0) * (1.0 - age / 2.6));
    }
    return b;
  }
`

const bladeVertex = /* glsl */ `
  ${DISC_GLSL}
  ${BEND_GLSL}
  uniform vec3 uBase; uniform vec3 uTip; uniform vec3 uPetal;
  attribute vec3 aRoot; attribute vec4 aRnd;
  varying vec3 vCol;
  void main() {
    float h = position.y;
    float H = aRoot.z * discHeight(aRoot.xy);
    float wid = (1.0 - h * h * 0.92) * 0.032 * aRnd.y;
    vec2 dir = vec2(cos(aRnd.w), sin(aRnd.w));
    vec3 local = vec3(dir.x * position.x * wid, h * H, dir.y * position.x * wid);
    vec2 b = leanAt(aRoot.xy, aRnd.x);
    float k = h * h;
    vec3 wp = vec3(aRoot.x, 0.0, aRoot.y) + local + vec3(b.x, -dot(b, b) * 0.35, b.y) * (k * H);
    vec3 c = mix(uBase, uTip, k) * (0.82 + 0.36 * aRnd.z) * (0.55 + 0.45 * h);
    c = mix(c, uPetal, smoothstep(0.55, 1.0, h) * step(0.93, aRnd.z) * 0.9);   // a few petal-tinted tips
    vCol = c;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
`

const flowerVertex = /* glsl */ `
  ${DISC_GLSL}
  ${BEND_GLSL}
  uniform vec3 uPetal; uniform float uGlow;
  attribute vec3 aRoot; attribute vec4 aRnd; attribute float aT;
  varying vec3 vCol;
  void main() {
    float dh = discHeight(aRoot.xy);
    float H = aRoot.z * dh;
    vec2 b = leanAt(aRoot.xy, aRnd.x);
    vec3 top = vec3(aRoot.x, H, aRoot.y) + vec3(b.x, -dot(b, b) * 0.35, b.y) * H;
    // no flowers right at the shoes; they grow in size away from the feet and vanish with the rim
    float sz = (0.10 + 0.07 * aRnd.y) * smoothstep(0.12, 0.3, length(aRoot.xy - DISC_C) / DISC_R) * smoothstep(0.1, 0.5, dh);
    vec2 dir = vec2(cos(aRnd.w), sin(aRnd.w));
    vec3 loc = vec3(dir.x * position.x - dir.y * position.z, position.y, dir.y * position.x + dir.x * position.z) * sz;
    vCol = mix(vec3(1.0, 0.92, 0.66), uPetal * (0.9 + 0.25 * aRnd.z) * (1.0 + uGlow), smoothstep(0.12, 0.4, aT));
    gl_Position = projectionMatrix * viewMatrix * vec4(top + loc, 1.0);
  }
`

const fragment = /* glsl */ `
  varying vec3 vCol;
  void main() {
    gl_FragColor = vec4(vCol, 1.0);
    #include <colorspace_fragment>
  }
`

export function Meadow() {
  const live = useLivePalette()
  const quality = qualityStore.use()
  const reduced = useReducedMotion()
  const data = useMemo(seedMeadow, [])

  const bladeGeo = useMemo(() => {
    const base = bladeGeometry()
    const g = new InstancedBufferGeometry()
    g.index = base.index
    g.setAttribute('position', base.getAttribute('position'))
    g.setAttribute('aRoot', new InstancedBufferAttribute(data.root, 3))
    g.setAttribute('aRnd', new InstancedBufferAttribute(data.rnd, 4))
    return g
  }, [data])

  const flowerGeo = useMemo(() => {
    const base = flowerGeometry()
    const g = new InstancedBufferGeometry()
    g.setAttribute('position', base.getAttribute('position'))
    g.setAttribute('aT', base.getAttribute('aT'))
    // flowers ride the first N blades' stems: same instance buffers, no extra data
    g.setAttribute('aRoot', new InstancedBufferAttribute(data.root, 3))
    g.setAttribute('aRnd', new InstancedBufferAttribute(data.rnd, 4))
    return g
  }, [data])

  useEffect(() => {
    bladeGeo.instanceCount = Math.min(MAX_BLADES, quality.grassBlades)
    flowerGeo.instanceCount = Math.min(MAX_FLOWERS, quality.grassFlowers)
  }, [bladeGeo, flowerGeo, quality.grassBlades, quality.grassFlowers])

  const shared = useMemo(
    () => ({
      uTime: { value: 0 }, uNow: { value: 0 }, uWind: { value: 0 }, uPush: { value: 0 },
      uPointer: { value: new Vector2(99, 99) },
      uClicks: { value: clickSlots },
      uPetal: { value: new Color() },
    }),
    [],
  )
  const bladeMat = useMemo(
    () => new ShaderMaterial({
      vertexShader: bladeVertex, fragmentShader: fragment, side: DoubleSide,
      uniforms: { ...shared, uBase: { value: new Color() }, uTip: { value: new Color() } },
    }),
    [shared],
  )
  const flowerMat = useMemo(
    () => new ShaderMaterial({
      vertexShader: flowerVertex, fragmentShader: fragment, side: DoubleSide,
      uniforms: { ...shared, uGlow: { value: 0 } },
    }),
    [shared],
  )

  useEffect(() => () => { bladeGeo.dispose(); flowerGeo.dispose(); bladeMat.dispose(); flowerMat.dispose() }, [bladeGeo, flowerGeo, bladeMat, flowerMat])

  const blades = useRef<Mesh>(null)
  const flowers = useRef<Mesh>(null)
  const ray = useMemo(() => new Raycaster(), [])
  const plane = useMemo(() => new Plane(new Vector3(0, 1, 0), 0), [])
  const hit = useMemo(() => new Vector3(), [])
  const ndc = useMemo(() => new Vector2(), [])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1)
    const cam = state.camera as PerspectiveCamera
    const u = shared
    u.uPetal.value.copy(live.petal)
    bladeMat.uniforms.uBase.value.copy(live.grassBase)
    bladeMat.uniforms.uTip.value.copy(live.grassTip)
    flowerMat.uniforms.uGlow.value = live.petalEmissiveIntensity * 0.9

    if (reduced) { u.uWind.value = 0; u.uPush.value = 0; u.uNow.value = 7.3; return } // "still": frozen, calm-looking field
    u.uTime.value += dt
    u.uNow.value = (performance.now() / 1000) % WRAP

    // the breeze strengthens with the petal spiral / tornado and with fast cursor movement
    const windTarget = anim.spiral * 0.7 + anim.tornado * 1.8 + Math.min(anim.cursorSpeed * 0.05, 0.5)
    u.uWind.value += (windTarget - u.uWind.value) * (1 - Math.exp(-dt * 2.2))

    // cursor position on the ground (the canvas has no pointer events, so this is the shared pointer state)
    let pushTarget = 0
    if (pointer.inside) {
      ndc.set(pointer.x, pointer.y)
      ray.setFromCamera(ndc, cam)
      if (ray.ray.intersectPlane(plane, hit) && hit.z < cam.position.z - 1) {
        u.uPointer.value.set(hit.x, hit.z)
        pushTarget = Math.min(1.2, 0.25 + anim.cursorSpeed * 0.08)
      }
    }
    u.uPush.value += (pushTarget - u.uPush.value) * (1 - Math.exp(-dt * 4))
  })

  return (
    <>
      <mesh ref={blades} geometry={bladeGeo} material={bladeMat} frustumCulled={false} />
      <mesh ref={flowers} geometry={flowerGeo} material={flowerMat} frustumCulled={false} />
    </>
  )
}
