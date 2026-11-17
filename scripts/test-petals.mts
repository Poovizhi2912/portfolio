// Deterministic checks of the petal physics. Run: node scripts/test-petals.mts
import { createCursor, createFx, createPetals, MAX_PETALS, MAX_SPEED, stepPetals, updateCursor, type Fx, type World } from '../src/scene/petalSim.ts'
import { phaseAt, themeEnvelopes, TIMELINE } from '../src/anim/timeline.ts'

function lcg(seed: number) {
  let s = seed >>> 0
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

const halfH = Math.tan((30 * Math.PI) / 360) * 7.7
const world: World = { halfH, halfW: halfH * 1.5, camY: 1.73, topY: 1.73 + halfH + 0.3 }
const N = 70
let failed = 0
const check = (name: string, ok: boolean, info = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`)
  if (!ok) failed++
}

function sim(opts: { seconds: number; fps?: number; cursor?: (t: number) => [number, number] | null; seed?: number }) {
  const fps = opts.fps ?? 60
  const dt = 1 / fps
  const rand = lcg(opts.seed ?? 7)
  const d = createPetals(N, rand)
  const cur = createCursor()
  let t = 0
  let maxSpeed = 0
  let maxStep = 0
  const speedLog: number[][] = []
  for (let f = 0; f < opts.seconds * fps; f++) {
    t += dt
    const c = opts.cursor?.(t) ?? null
    updateCursor(cur, c ? c[0] : 0, c ? c[1] : 0, !!c, dt)
    const before = Float32Array.from(d.pos)
    stepPetals(d, N, 0, t, dt, world, cur, !!c, undefined, rand)
    const row: number[] = []
    for (let i = 0; i < N; i++) {
      const sp = Math.hypot(d.vel[i * 3], d.vel[i * 3 + 1], d.vel[i * 3 + 2])
      row.push(sp)
      maxSpeed = Math.max(maxSpeed, sp)
      const step = Math.hypot(d.pos[i * 3] - before[i * 3], d.pos[i * 3 + 1] - before[i * 3 + 1], d.pos[i * 3 + 2] - before[i * 3 + 2])
      const respawned = d.pos[i * 3 + 1] - before[i * 3 + 1] > 1 // recycled from the floor to above the top edge
      if (!respawned && f > 0) maxStep = Math.max(maxStep, step) // frame 0 is the initial placement
    }
    speedLog.push(row)
  }
  return { d, maxSpeed, maxStep, speedLog, cur }
}

// 1 ── autonomous floating, no cursor
{
  const a = sim({ seconds: 0.1 })
  const b = sim({ seconds: 12 })
  let moved = 0
  for (let i = 0; i < N; i++) moved += Math.hypot(b.d.pos[i * 3] - a.d.pos[i * 3], b.d.pos[i * 3 + 1] - a.d.pos[i * 3 + 1])
  const finite = Array.from(b.d.pos).every(Number.isFinite)
  check('petals drift on their own (no cursor)', moved / N > 0.3, `mean displacement ${(moved / N).toFixed(2)} u in 12 s`)
  check('ambient speed stays gentle', b.maxSpeed < 0.5, `max ${b.maxSpeed.toFixed(2)} u/s`)
  check('state stays finite', finite)
  let inBounds = true
  for (let i = 0; i < N; i++) {
    const x = b.d.pos[i * 3], y = b.d.pos[i * 3 + 1]
    if (Math.abs(x) > world.halfW * 1.6 || y < -0.3 || y > world.topY + 1.2) inBounds = false
  }
  check('petals stay in the scene volume', inBounds)
}

// helper: a cursor that sweeps horizontally through the middle of the petal field at a given speed
const sweep = (speed: number, startT = 1) => (t: number): [number, number] | null => {
  const k = t - startT
  if (k < 0) return null
  const len = world.halfW * 1.6
  const x = -world.halfW * 0.8 + k * speed
  if (x > world.halfW * 0.8) return null
  return [x, world.camY + 0.4 + Math.sin(k * 2) * 0.1]
}
const peak = (r: ReturnType<typeof sim>, fromFrame: number) => {
  let m = 0
  for (let f = fromFrame; f < r.speedLog.length; f++) for (const v of r.speedLog[f]) m = Math.max(m, v)
  return m
}

// 2 ── response scales with cursor speed (slow = nudge, fast = breeze) and stays bounded
const slow = sim({ seconds: 8, cursor: sweep(1.2) })
const fast = sim({ seconds: 8, cursor: sweep(14) })
const calm = sim({ seconds: 8 })
const pSlow = peak(slow, 60), pFast = peak(fast, 60), pCalm = peak(calm, 60)
check('slow cursor disturbs petals gently', pSlow > pCalm * 1.5 && pSlow < 1.8, `calm ${pCalm.toFixed(2)} / slow ${pSlow.toFixed(2)} u/s`)
check('fast cursor makes a stronger breeze than slow', pFast > pSlow * 1.15, `slow ${pSlow.toFixed(2)} / fast ${pFast.toFixed(2)} u/s`)
check('speed is capped (no launching)', fast.maxSpeed <= MAX_SPEED + 1e-3, `peak ${fast.maxSpeed.toFixed(2)} ≤ ${MAX_SPEED}`)

// 3 ── no snapping / teleporting: per-frame travel is bounded by the speed cap
check('no teleporting between frames', Math.max(fast.maxStep, slow.maxStep) <= MAX_SPEED / 60 * 1.05, `max step ${Math.max(fast.maxStep, slow.maxStep).toFixed(4)} u/frame`)

// 4 ── far-away petals are untouched (identical seed, with/without cursor, short horizon)
{
  const hold = (): [number, number] => [0, world.camY]
  const withC = sim({ seconds: 0.6, cursor: hold })
  const without = sim({ seconds: 0.6 })
  const radius = world.halfH * 0.55
  let nearDiff = 0, farDiff = 0, near = 0, far = 0
  for (let i = 0; i < N; i++) {
    const dx = without.d.pos[i * 3] - 0, dy = without.d.pos[i * 3 + 1] - world.camY
    const diff = Math.hypot(withC.d.pos[i * 3] - without.d.pos[i * 3], withC.d.pos[i * 3 + 1] - without.d.pos[i * 3 + 1])
    if (Math.hypot(dx, dy) < radius * 0.8) { nearDiff += diff; near++ } else if (Math.hypot(dx, dy) > radius * 1.5) { farDiff += diff; far++ }
  }
  check('petals outside the interaction field are unaffected', far > 0 && farDiff / far < 1e-3, `far Δ ${(farDiff / Math.max(far, 1)).toExponential(1)} (${far} petals)`)
  check('petals inside the field react', near === 0 || nearDiff / near > 0.01, `near Δ ${(nearDiff / Math.max(near, 1)).toFixed(3)} (${near} petals)`)
}

// 5 ── recovery: after the cursor leaves, motion settles back to ambient
{
  const r = sim({ seconds: 12, cursor: (t) => (t < 4 ? [0.2 * Math.sin(t * 9) * 2, world.camY + 0.3 * Math.cos(t * 7)] : null) })
  const calmAfter = peak(r, 8 * 60) // from 8 s on (4 s after the cursor left)
  check('petals return to gentle floating after the breeze', calmAfter < 0.5, `speed 4 s after cursor left: ${calmAfter.toFixed(2)} u/s`)
}

// 6 ── frame-rate independence (30 vs 144 fps, no cursor)
{
  const a = sim({ seconds: 5, fps: 30 }), b = sim({ seconds: 5, fps: 144 })
  let diff = 0
  for (let i = 0; i < N; i++) diff += Math.hypot(a.d.pos[i * 3] - b.d.pos[i * 3], a.d.pos[i * 3 + 1] - b.d.pos[i * 3 + 1])
  check('result is frame-rate independent', diff / N < 0.12, `mean position gap ${(diff / N).toFixed(3)} u after 5 s`)
}

// 7 ── radial push + tangential swirl (petals curve around the cursor; direction varies per petal)
{
  const probe = (side: number) => {
    const d = createPetals(1, lcg(3))
    const cur = createCursor()
    d.homeX[0] = 0; d.yNorm[0] = (world.camY - 0.2) / (world.topY - 0.2); d.side[0] = side
    stepPetals(d, 1, 0, 0, 1 / 60, world, cur, false, undefined, lcg(1)) // place
    const x0 = d.pos[0], y0 = d.pos[1]
    d.vel.fill(0)
    Object.assign(cur, { ready: true, x: x0 - 0.4, y: y0, vx: 0, vy: 1.5 }) // cursor to the left, moving up
    const wx = d.vel[0]
    for (let i = 0; i < 12; i++) stepPetals(d, 1, 0, i / 60, 1 / 60, world, cur, true, undefined, lcg(1))
    return { dx: d.pos[0] - x0 - wx, dy: d.pos[1] - y0 }
  }
  const a = probe(1), b = probe(-1)
  check('cursor pushes petals away (radial)', a.dx > 0.003 && b.dx > 0.003, `Δx ${a.dx.toFixed(3)} / ${b.dx.toFixed(3)}`)
  check('swirl direction differs per petal (tangential)', Math.abs(a.dy - b.dy) > 0.004, `Δy ${a.dy.toFixed(3)} vs ${b.dy.toFixed(3)}`)
}


// 8 ── hover spiral: petals gradually converge on orbits around the character, then disperse back to floating
const CX = 0, CY = 1.65
const orbitStats = (d: ReturnType<typeof createPetals>, n: number) => {
  let rs = 0, r2 = 0, near = 0, c = 0
  for (let i = 0; i < n; i++) {
    const r = Math.hypot(d.pos[i * 3] - CX, d.pos[i * 3 + 2]); rs += r; r2 += r * r; c++
    if (d.cap[i] > 0.5) near++
  }
  const mean = rs / c
  return { mean, spread: Math.sqrt(Math.max(0, r2 / c - mean * mean)), captured: near / n }
}
function runFx(seconds: number, fxAt: (t: number) => Partial<Fx>, extra = 0, seed = 11) {
  const rand = lcg(seed)
  const d = createPetals(MAX_PETALS, rand)
  const cur = createCursor()
  let t = 0
  const log: { t: number; used: number; mean: number; spread: number; captured: number; maxSp: number; maxStep: number }[] = []
  let maxStep = 0
  for (let f = 0; f < seconds * 60; f++) {
    t += 1 / 60
    const fx: Fx = { ...createFx(), ...fxAt(t) }
    const before = Float32Array.from(d.pos)
    const used = stepPetals(d, N, extra, t, 1 / 60, world, cur, false, fx, rand)
    let ms = 0
    for (let i = 0; i < used; i++) {
      ms = Math.max(ms, Math.hypot(d.vel[i * 3], d.vel[i * 3 + 1], d.vel[i * 3 + 2]))
      const st = Math.hypot(d.pos[i*3]-before[i*3], d.pos[i*3+1]-before[i*3+1], d.pos[i*3+2]-before[i*3+2])
      if (f > 0 && d.pos[i*3+1] - before[i*3+1] < 1 && st < 3 && before[i*3] !== 0) maxStep = Math.max(maxStep, st)
    }
    if (f % 30 === 0) log.push({ t, used, ...orbitStats(d, N), maxSp: ms, maxStep })
  }
  return { d, log, maxStep }
}
{
  const ramp = (t: number) => ({ spiral: Math.min(1, t / 1.5) * 0.8 * (t < 6 ? 1 : Math.max(0, 1 - (t - 6) / 1.5)), hoverOn: t < 6, hoverX: -2.4, hoverY: 1.8 })
  const r = runFx(14, ramp)
  const at = (t: number) => r.log.find((l) => l.t >= t)!
  check('hover: capture is gradual (not instant)', at(0.5).captured < 0.5 && at(3).captured > at(0.5).captured, `captured ${(at(0.5).captured * 100) | 0}% @0.5s -> ${(at(3).captured * 100) | 0}% @3s`)
  check('hover: most petals end up orbiting the character', at(5).captured > 0.6, `${(at(5).captured * 100) | 0}% captured`)
  check('hover: orbits have different radii (not a rigid ring)', at(5).spread > 0.3, `radius spread σ=${at(5).spread.toFixed(2)} around mean ${at(5).mean.toFixed(2)}`)
  check('hover: petals disperse back to autonomous floating', at(13).captured < 0.05, `${(at(13).captured * 100) | 0}% still captured @13s`)
  const dirs = new Set<number>(); for (let i = 0; i < N; i++) dirs.add(Math.sign(r.d.omega[i]))
  check('hover: both orbit directions exist, with varied speeds', dirs.size === 2 && new Set(Array.from(r.d.omega).map((o) => Math.round(Math.abs(o) * 10))).size > 5)
  check('hover: speeds stay in a gentle breeze range', Math.max(...r.log.map((l) => l.maxSp)) < 6.5, `peak ${Math.max(...r.log.map((l) => l.maxSp)).toFixed(2)} u/s`)
}

// 9 ── tornado: extras fly in, funnel widens, everything disperses, extras retire
{
  const s = 1
  const env = (t: number) => ({ ...themeEnvelopes(t, s), spiral: themeEnvelopes(t, s).themeSpiral })
  const r = runFx(8, (t) => { const e = themeEnvelopes(t, s); return { spiral: e.themeSpiral, tornado: e.tornado, disperse: e.disperse } }, 70)
  const at = (t: number) => r.log.find((l) => l.t >= t)!
  void env
  check('tornado: extra petals fly in from the boundary', at(1.6).used > N + 30, `${at(1.6).used} instances in use @1.6s (base ${N})`)
  check('tornado: orbit radius opens up as it develops', at(2.0).mean > at(0.3).mean * 1.6, `mean radius ${at(0.3).mean.toFixed(2)} -> ${at(2.0).mean.toFixed(2)}`)
  check('tornado: nearly all petals are captured at the peak', at(2.0).captured > 0.85, `${(at(2.0).captured * 100) | 0}%`)
  check('tornado: extras retire and normal count returns', at(7.5).used === N, `${at(7.5).used} instances @7.5s`)
  check('tornado: base petals return to free floating', at(7.5).captured < 0.1, `${(at(7.5).captured * 100) | 0}% captured`)
  check('tornado: bounded speed', Math.max(...r.log.map((l) => l.maxSp)) < 8, `peak ${Math.max(...r.log.map((l) => l.maxSp)).toFixed(2)} u/s`)
}

// 10 ── timeline envelopes and phase order
{
  const phases: string[] = []
  for (let t = 0; t < 4; t += 0.05) { const p = phaseAt(t); if (phases.at(-1) !== p) phases.push(p) }
  check('timeline: phases run gather → tornado → transform → reveal → arrive → none', phases.join(',') === 'gather,tornado,transform,reveal,arrive,none', phases.join(' → '))
  const e0 = themeEnvelopes(0), eMid = themeEnvelopes(TIMELINE.transform), eEnd = themeEnvelopes(TIMELINE.end)
  check('timeline: tornado envelops the scene at the moment the theme flips', eMid.tornado > 0.7 && eMid.veil > 0.7, `tornado ${eMid.tornado.toFixed(2)}, veil ${eMid.veil.toFixed(2)}`)
  check('timeline: starts and ends at rest', e0.tornado === 0 && e0.veil === 0 && eEnd.tornado === 0 && eEnd.veil === 0 && eEnd.disperse === 0)
  check('timeline: total duration within the 2.5–4 s brief', TIMELINE.end >= 2.5 && TIMELINE.end <= 4, `${TIMELINE.end} s (low profile ${(TIMELINE.end * 0.85).toFixed(2)} s)`)
}

console.log(failed ? `\n${failed} check(s) failed` : '\nAll petal checks passed')
process.exit(failed ? 1 : 0)
