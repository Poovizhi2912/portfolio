import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three'
import { useLivePalette } from './LivePalette'
import { refreshStageRect, stageRect } from './pointer'
import { DISC, WRAP, clickSlots, discRadius } from './field'
import { anim } from '../anim/controller'
import { useReducedMotion } from '../lib/useMedia'

const vertex = /* glsl */ `
  varying vec2 vXZ;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vXZ = w.xz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const fragment = /* glsl */ `
  uniform vec3 uMeadow;   // ground colour between the blades
  uniform vec3 uGlint;
  uniform vec3 uPetal;    // petal colour: tiny flowers scattered over the ground
  varying vec2 vXZ;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main() {
    vec2 d = vXZ - vec2(${DISC.cx.toFixed(3)}, ${DISC.cz.toFixed(3)});
    float rr = length(d) / ${DISC.r.toFixed(3)};                  // 0 at the feet, 1 at the rim
    float alpha = (1.0 - smoothstep(0.3, 1.0, rr)) * 0.96;          // round fade
    if (alpha < 0.004) discard;

    // mown stripes, a soft shadow where she stands, and petal-coloured flecks
    vec3 col = uMeadow * (0.93 + 0.1 * (0.5 + 0.5 * sin(vXZ.x * 1.3 + sin(vXZ.y * 0.8) * 2.0)));
    col *= 1.0 - 0.2 * exp(-dot(d / vec2(0.9, 0.5), d / vec2(0.9, 0.5)));
    vec2 fq = vXZ * 4.0; vec2 fc = floor(fq);
    vec2 fo = (vec2(hash(fc + 1.3), hash(fc + 2.7)) - 0.5) * 0.5;
    float fl = step(0.9, hash(fc)) * smoothstep(0.17, 0.08, length(fract(fq) - 0.5 - fo));
    col = mix(col, uPetal, fl * 0.85);
    col = mix(col, uGlint, smoothstep(0.55, 1.0, rr) * 0.25);       // a touch of haze toward the rim

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

/**
 * The ground is a round meadow disc centred on the character's feet that fades out radially. The blades themselves live in
 * Meadow.tsx. This component also turns ground clicks into world positions (raycast onto the y = 0 plane) and queues them in
 * a ring buffer that the grass shader reads, so a click sends a shock wave through the blades.
 */
export function Ground() {
  const live = useLivePalette()
  const reduced = useReducedMotion()
  const slot = useMemo(() => ({ i: 0 }), [])

  const uniforms = useMemo(
    () => ({ uMeadow: { value: new Color() }, uGlint: { value: new Color() }, uPetal: { value: new Color() } }),
    [],
  )

  // Reused scratch objects: nothing is allocated per frame or per click.
  const hit = useMemo(() => new Vector3(), [])
  const ndc = useMemo(() => new Vector2(), [])
  const ray = useMemo(() => new Raycaster(), [])
  const plane = useMemo(() => new Plane(new Vector3(0, 1, 0), 0), [])

  useFrame((state) => {
    uniforms.uMeadow.value.copy(live.meadow)
    uniforms.uGlint.value.copy(live.glint)
    uniforms.uPetal.value.copy(live.petal)

    const cam = state.camera as PerspectiveCamera
    const now = (performance.now() / 1000) % WRAP
    for (const c of anim.clicks) {
      if (!c.pending) continue
      c.pending = false
      if (reduced) continue
      refreshStageRect()
      ndc.set(((c.x - stageRect.l) / stageRect.w) * 2 - 1, -(((c.y - stageRect.t) / stageRect.h) * 2 - 1))
      if (ndc.x < -1 || ndc.x > 1 || ndc.y < -1 || ndc.y > 1) continue // click outside the stage
      ray.setFromCamera(ndc, cam)
      if (!ray.ray.intersectPlane(plane, hit) || hit.z > cam.position.z - 1) continue // pointing at the sky
      if (discRadius(hit.x, hit.z) > 1.25) continue // not on the field
      const s = slot.i
      slot.i = (s + 1) % clickSlots.length // the oldest is recycled: clicks overlap freely
      clickSlots[s].set(hit.x, hit.z, now, 1)
      anim.lastRippleAt = performance.now()
    }
  })

  return (
    <mesh rotation-x={-Math.PI / 2} position={[DISC.cx, 0, DISC.cz]} renderOrder={1}>
      <circleGeometry args={[DISC.r * 1.05, 72]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} transparent depthWrite={false} />
    </mesh>
  )
}
