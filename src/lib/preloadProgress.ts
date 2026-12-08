type Part = 'data' | 'scene'

const tasks = { data: 0, scene: 0 }
let target = 0
let shown = 0
let display = 0
let lastRounded = -1
let settled = false
let lastNow = performance.now()
const listeners = new Set<() => void>()
const settleListeners = new Set<() => void>()

function retarget() {
  target = (tasks.data * 0.5 + tasks.scene * 0.5) * 100
}

function notify() {
  for (const fn of listeners) fn()
}

function settle() {
  if (settled) return
  settled = true
  display = 100
  lastRounded = 100
  notify()
  document.documentElement.dataset.preloadSettled = '1'
  for (const fn of settleListeners) fn()
  settleListeners.clear()
}

function paint(n: number) {
  const clamped = Math.max(0, Math.min(100, n))
  display = clamped
  const r = Math.round(clamped)
  if (r === lastRounded) return
  lastRounded = r
  notify()
}

/** Reports 0–1 for one half of the splash (asset bytes, or the 3D scene becoming ready). */
let controllerStarted = false

export function reportPreload(part: Part, value: number) {
  if (!controllerStarted) startPreloadController()
  const v = Math.max(0, Math.min(1, value))
  if (v > tasks[part]) tasks[part] = v
  retarget()
}

export function subscribePreload(onStoreChange: () => void) {
  listeners.add(onStoreChange)
  return () => listeners.delete(onStoreChange)
}

export function getPreloadSnapshot() {
  return lastRounded < 0 ? 0 : lastRounded
}

export function getPreloadFillScale() {
  return display / 100
}

export function isPreloadSettled() {
  return settled
}

export function whenPreloadSettled(fn: () => void) {
  if (settled) {
    fn()
    return () => {}
  }
  settleListeners.add(fn)
  return () => settleListeners.delete(fn)
}

export function startPreloadController() {
  if (controllerStarted) return
  controllerStarted = true
  document.documentElement.classList.add('is-preloading')
  document.getElementById('root')?.setAttribute('inert', '')

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

  window.setTimeout(() => {
    tasks.data = 1
    tasks.scene = 1
    retarget()
  }, 20_000)

  function frame(now: number) {
    if (settled) return
    const dt = Math.min(48, now - lastNow)
    lastNow = now
    if (reduce) shown = target
    else if (shown < target) shown = Math.min(target, shown + (dt / 1000) * 72)
    paint(shown)
    if (tasks.data >= 1 && tasks.scene >= 1 && shown >= 99.9) settle()
    else requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

export function finishPreloadShell() {
  document.getElementById('root')?.removeAttribute('inert')
  document.documentElement.classList.remove('is-preloading')
}