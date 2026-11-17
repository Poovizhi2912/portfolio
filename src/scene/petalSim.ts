/**
 * Petal simulation: pure typed-array maths, no three.js / React. Keeping it separate from rendering means it allocates
 * nothing per frame and can be unit-tested in plain Node (scripts/test-petals.mts).
 *
 * Every petal is steered by *blended* influences, never switched between modes:
 *   - ambient flow: slow fall + per-petal sway; velocity is relaxed toward it (that is the "damping"), weighted (1 - cap);
 *   - cursor field: proximity-weighted radial push + tangential swirl + breeze along the cursor's motion, scaled by speed;
 *   - orbit capture: `cap` (0..1, eased per petal) pulls the petal onto its own spiral lane around the character with a
 *     spring-damper, so trajectories curve and lag naturally instead of sitting on a rigid circle;
 *   - tornado: widens each lane into a funnel (radius grows with height), speeds it up, and calls in extra petals
 *     from the scene boundary; `disperse` then flings everything outward again.
 */

/** Maximum instances ever allocated: base petals + the extras that fly in for the tornado. */
export const MAX_PETALS = 170

export interface PetalData {
  pos: Float32Array; vel: Float32Array
  rot: Float32Array; ang: Float32Array; spin0: Float32Array
  scale: Float32Array; phase: Float32Array; fall: Float32Array; freq: Float32Array
  homeX: Float32Array; side: Float32Array; yNorm: Float32Array
  // orbit / spiral
  cap: Float32Array; theta: Float32Array; rank: Float32Array
  orbR: Float32Array; orbY: Float32Array; omega: Float32Array
  /** 1 for base petals; extras ease 0 -> 1 while the tornado is on and back to 0 afterwards. */
  alive: Float32Array
  spawned: Uint8Array
  placed: boolean
}

export function createPetals(n = MAX_PETALS, rand: () => number = Math.random): PetalData {
  const f = (k = n) => new Float32Array(k)
  const d: PetalData = {
    pos: f(n * 3), vel: f(n * 3), rot: f(n * 3), ang: f(n * 3), spin0: f(n * 3),
    scale: f(), phase: f(), fall: f(), freq: f(), homeX: f(), side: f(), yNorm: f(),
    cap: f(), theta: f(), rank: f(), orbR: f(), orbY: f(), omega: f(), alive: new Float32Array(n).fill(1),
    spawned: new Uint8Array(n), placed: false,
  }
  for (let i = 0; i < n; i++) {
    d.homeX[i] = ((rand() + rand() + rand()) / 3) * 2 - 1 // centre-biased lane in -1..1
    d.yNorm[i] = rand()
    d.pos[i * 3 + 2] = -2.2 + rand() * 3.6
    d.scale[i] = 0.3 + rand() * 0.5
    d.phase[i] = rand() * Math.PI * 2
    d.fall[i] = 0.07 + rand() * 0.16
    d.freq[i] = 0.35 + rand() * 0.5
    d.side[i] = rand() < 0.5 ? -1 : 1
    for (let k = 0; k < 3; k++) d.rot[i * 3 + k] = rand() * 6.28
    d.spin0[i * 3] = (rand() - 0.5) * 0.9
    d.spin0[i * 3 + 1] = (rand() - 0.5) * 1.1
    d.spin0[i * 3 + 2] = (rand() - 0.5) * 0.7
    for (let k = 0; k < 3; k++) d.ang[i * 3 + k] = d.spin0[i * 3 + k]
    // orbit lane: different radius, depth (via theta), speed and (mostly shared) direction per petal
    d.rank[i] = rand()
    d.theta[i] = rand() * Math.PI * 2
    d.orbR[i] = 0.8 + rand() * 1.5
    d.orbY[i] = rand()
    d.omega[i] = (0.55 + rand() * 0.95) * (rand() < 0.8 ? 1 : -1)
  }
  return d
}

/** Smoothed cursor in world space (z = 0 plane) with a smoothed velocity estimate. */
export interface CursorState { x: number; y: number; vx: number; vy: number; ready: boolean }
export const createCursor = (): CursorState => ({ x: 0, y: 0, vx: 0, vy: 0, ready: false })

export function updateCursor(c: CursorState, tx: number, ty: number, active: boolean, dt: number) {
  if (!c.ready && active) { c.x = tx; c.y = ty; c.ready = true }
  const px = c.x, py = c.y
  if (active) {
    const k = 1 - Math.exp(-dt * 16)
    c.x += (tx - c.x) * k
    c.y += (ty - c.y) * k
  }
  const kv = 1 - Math.exp(-dt * 9)
  const inv = 1 / Math.max(dt, 1e-4)
  c.vx += ((c.x - px) * inv - c.vx) * kv
  c.vy += ((c.y - py) * inv - c.vy) * kv
}

export interface World { halfW: number; halfH: number; camY: number; topY: number }

/** Animation inputs for this frame (all envelopes 0..1, produced by anim/controller.ts). */
export interface Fx {
  spiral: number; tornado: number; disperse: number
  hoverOn: boolean; hoverX: number; hoverY: number // hover point in world space
  centerX: number; centerY: number; height: number // the character the spiral orbits
}
export const createFx = (): Fx => ({ spiral: 0, tornado: 0, disperse: 0, hoverOn: false, hoverX: 0, hoverY: 0, centerX: 0, centerY: 1.65, height: 3.3 })

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

export const MAX_SPEED = 3.2

/**
 * Advance petals by dt seconds. `base` petals always exist; up to `extra` more join for the tornado.
 * Returns how many instances are currently in use (base + live extras).
 */
export function stepPetals(
  d: PetalData, base: number, extra: number, t: number, dt: number, w: World, cur: CursorState, active: boolean,
  fx: Fx = createFx(), rand: () => number = Math.random,
): number {
  const { pos, vel, rot, ang, spin0 } = d
  const speed = Math.hypot(cur.vx, cur.vy)
  const wind = clamp(speed / 6, 0, 1.8) // gentle at low speed, stronger when flicked
  const radius = w.halfH * 0.55
  const r2 = radius * radius
  const windScale = speed > 14 ? 14 / speed : 1 // a very fast flick cannot launch petals
  const wvx = cur.vx * windScale, wvy = cur.vy * windScale
  const relax = 1 - Math.exp(-dt * 1.5)
  const spinRelax = 1 - Math.exp(-dt * 1.1)
  const capRate = 1 - Math.exp(-dt * 1.8)
  const aliveRate = 1 - Math.exp(-dt * 1.5)
  const tornado = fx.tornado
  const maxIdx = Math.min(base + extra, d.cap.length)
  const yLo = 0.15 - tornado * 0.1
  const yHi = 3.15 + (w.topY + 0.3 - 3.15) * tornado
  let used = base

  for (let i = 0; i < maxIdx; i++) {
    const i3 = i * 3
    const isExtra = i >= base
    if (isExtra) {
      const target = tornado > 0.03 ? 1 : 0
      d.alive[i] += (target - d.alive[i]) * aliveRate
      if (d.alive[i] < 0.012 && target === 0) { d.alive[i] = 0; d.spawned[i] = 0; d.cap[i] = 0; continue }
      if (!d.spawned[i]) { // enter from the scene boundary
        const a = rand() * Math.PI * 2
        pos[i3] = fx.centerX + Math.cos(a) * (w.halfW + 0.5 + rand() * 1.2)
        pos[i3 + 1] = clamp(fx.centerY + Math.sin(a) * (w.halfH + 0.4 + rand()), 0.3, w.topY + 0.8)
        pos[i3 + 2] = -1.5 + rand() * 2.5
        vel[i3] = vel[i3 + 1] = vel[i3 + 2] = 0
        d.cap[i] = 0; d.spawned[i] = 1
      }
      used = i + 1
    } else if (!d.placed) {
      pos[i3] = d.homeX[i] * w.halfW * 0.98
      pos[i3 + 1] = 0.2 + d.yNorm[i] * (w.topY - 0.2)
      vel[i3] = vel[i3 + 1] = vel[i3 + 2] = 0
    }
    const homeX = d.homeX[i] * w.halfW * 0.98
    let x = pos[i3], y = pos[i3 + 1], z = pos[i3 + 2]

    // ── orbit capture weight: nearer petals (and lower-ranked ones) join first as `spiral` ramps up ──────────
    let prox = 0
    if (fx.hoverOn) prox = 1 - clamp(Math.hypot(x - fx.hoverX, y - fx.hoverY) / (w.halfW * 1.1), 0, 1)
    const thr = d.rank[i] * 0.72 - prox * 0.35
    const gate = smooth(0.02, 0.12, fx.spiral) // no spiral => no capture, whatever the proximity
    const want = gate * (isExtra ? smooth(0, 0.5, fx.spiral) : smooth(thr, thr + 0.28, fx.spiral * 1.12))
    d.cap[i] += (want - d.cap[i]) * capRate
    const cap = d.cap[i]

    const ph = d.phase[i], f = d.freq[i]
    // ambient flow, relaxed toward only as much as the petal is *not* captured
    const fx_ = Math.sin(t * f + ph) * 0.16 + clamp((homeX - x) * 0.08, -0.2, 0.2)
    const fy_ = -d.fall[i] + Math.sin(t * f * 1.7 + ph * 2) * 0.05
    const fz_ = Math.cos(t * f * 0.8 + ph) * 0.05
    const rl = relax * (1 - cap)
    vel[i3] += (fx_ - vel[i3]) * rl
    vel[i3 + 1] += (fy_ - vel[i3 + 1]) * rl
    vel[i3 + 2] += (fz_ - vel[i3 + 2]) * rl

    // ── cursor field (weaker on petals that are riding a spiral) ─────────────────────────────────────────
    if (active) {
      const dx = x - cur.x, dy = y - cur.y
      const d2 = dx * dx + dy * dy
      if (d2 < r2) {
        const dist = Math.sqrt(d2) + 1e-4
        let fall = 1 - dist / radius
        fall = fall * fall * (3 - 2 * fall)
        // A resting cursor barely nudges; strength grows with cursor speed (the "breeze").
        const infl = fall * (0.08 + 1.0 * wind) * (1 - 0.6 * cap)
        const nx = dx / dist, ny = dy / dist
        const side = d.side[i]
        vel[i3] += (nx * 3.4 - ny * 2.6 * side + wvx * 1.2) * infl * dt
        vel[i3 + 1] += (ny * 3.4 + nx * 2.6 * side + wvy * 1.2) * infl * dt
        vel[i3 + 2] += Math.sin(ph * 3) * 1.2 * infl * dt
        ang[i3] += side * (1.5 + 3 * wind) * infl * dt * 4
        ang[i3 + 1] += -side * (2 + 3 * wind) * infl * dt * 4
        ang[i3 + 2] += side * (1 + 2 * wind) * infl * dt * 4
      }
    }

    // ── spiral / tornado lane: spring-damper toward a moving target on this petal's own orbit ───────────────
    let tumble = 1
    if (cap > 0.001) {
      const lane = d.orbY[i]
      const R = d.orbR[i] * (0.9 + tornado * (0.5 + 1.3 * lane)) * (1 + 0.09 * Math.sin(t * 0.7 + ph * 2))
      const om = d.omega[i] * (0.35 + 0.65 * cap) * (1 + 0.9 * tornado) * (1.25 - 0.3 * (d.orbR[i] - 0.8) / 1.5)
      d.theta[i] += om * dt
      const th = d.theta[i]
      const ty = yLo + lane * (yHi - yLo) + 0.12 * Math.sin(t * 0.9 + ph) + (0.22 + 0.4 * tornado) * Math.sin(th * 0.5 + ph) // helical weave: orbits become tilted spirals
      const tx = fx.centerX + R * Math.cos(th)
      const tz = R * 0.9 * Math.sin(th)
      const kp = 4.2 * cap
      const kd = 1.8 * Math.sqrt(kp)
      const ffx = -R * om * Math.sin(th), ffz = 0.9 * R * om * Math.cos(th)
      vel[i3] += (kp * (tx - x) + kd * (ffx - vel[i3])) * dt
      vel[i3 + 1] += (kp * (ty - y) + kd * (0 - vel[i3 + 1])) * dt
      vel[i3 + 2] += (kp * (tz - z) + kd * (ffz - vel[i3 + 2])) * dt
      tumble = 1 + 2.2 * cap + 1.6 * tornado
    }

    // ── dispersal after the tornado: an outward gust, each petal with its own strength ──────────────────────
    if (fx.disperse > 0.001) {
      const ox = x - fx.centerX, oy = y - fx.centerY, oz = z
      const inv = 1 / (Math.hypot(ox, oy, oz) + 0.3)
      const g = fx.disperse * 6.5 * (0.5 + 0.5 * d.rank[i]) * dt
      vel[i3] += ox * inv * g
      vel[i3 + 1] += oy * inv * g * 0.7
      vel[i3 + 2] += oz * inv * g * 0.5
    }

    const sp = Math.hypot(vel[i3], vel[i3 + 1], vel[i3 + 2])
    const cap_ = MAX_SPEED + cap * (1.6 + 1.6 * tornado) + fx.disperse * 1.5
    if (sp > cap_) { const k = cap_ / sp; vel[i3] *= k; vel[i3 + 1] *= k; vel[i3 + 2] *= k }

    x += vel[i3] * dt; y += vel[i3 + 1] * dt
    z = clamp(z + vel[i3 + 2] * dt, -2.4 - cap * 2.2, 1.6 + cap * 1.8)

    for (let k = 0; k < 3; k++) {
      ang[i3 + k] += (spin0[i3 + k] * tumble - ang[i3 + k]) * spinRelax
      ang[i3 + k] = clamp(ang[i3 + k], -9, 9)
      rot[i3 + k] += ang[i3 + k] * dt
    }

    // Recycle at the floor (free petals only): respawn above the top edge in a fresh lane.
    if (y < -0.15 && cap < 0.2) {
      y = w.topY + rand() * 0.6
      x = homeX + (rand() - 0.5) * 0.8
      vel[i3] = vel[i3 + 1] = vel[i3 + 2] = 0
    } else if (cap >= 0.2 && y < 0.02) { y = 0.02; vel[i3 + 1] = Math.abs(vel[i3 + 1]) * 0.2 } // captured petals skim the floor, never sink
    pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z
  }
  d.placed = true
  return used
}
