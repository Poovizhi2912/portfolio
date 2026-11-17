/**
 * Central animation state. Everything that animates the page/scene reads *numbers from this one mutable object*
 * instead of owning its own competing state, so effects blend (via envelopes) rather than fight:
 *
 *   idle ─ pointer-breeze ─ ground-ripple ─ hover-spiral ─ theme-gather → theme-tornado → theme-transform → theme-reveal
 *
 *  - `hover`   0..HOVER_MAX  eased capture strength while a UI control is hovered / focused
 *  - `themeSpiral`, `tornado`, `disperse`, `veil`  envelopes of the cinematic theme transition
 *  - `spiral`  = max(hover, themeSpiral): what the petal simulation orbits with
 *
 * The scene only *reads* these inside useFrame (refs/mutable data, never React state). The controller runs its own
 * rAF loop only while something is animating, so the theme transition (and the UI slide) work without WebGL.
 */
import { qualityStore } from '../lib/quality'
import { motionLevel } from '../lib/motion'
import { setTheme, themeStore, type Theme } from '../lib/theme'
import { phaseAt, themeEnvelopes, TIMELINE, type ThemePhase } from './timeline'

export type AnimState =
  | 'idle' | 'pointer-breeze' | 'hover-spiral' | 'ground-ripple'
  | 'theme-gather' | 'theme-tornado' | 'theme-transform' | 'theme-reveal'

export const HOVER_MAX = 0.8

export interface ClickRipple { x: number; y: number; pending: boolean }

export const anim = {
  state: 'idle' as AnimState,
  phase: 'none' as ThemePhase,
  busy: false,
  // hover
  hoverActive: false,
  hoverX: 0, hoverY: 0, // client coordinates of the hovered control's centre
  hover: 0,
  // theme transition envelopes
  themeSpiral: 0,
  tornado: 0,
  disperse: 0,
  veil: 0,
  // combined
  spiral: 0,
  // fed back by the scene
  cursorSpeed: 0,
  cursorVx: 0, cursorVy: 0,
  lastRippleAt: -1e9,
  clicks: [
    { x: 0, y: 0, pending: false }, { x: 0, y: 0, pending: false },
    { x: 0, y: 0, pending: false }, { x: 0, y: 0, pending: false },
  ] as ClickRipple[],
}

export const timelineScale = () => (qualityStore.get().level === 'low' ? 0.85 : 1)

const root = () => document.documentElement
const INTERACTIVE = 'a[href], button, [role="button"], input, select, textarea, summary, label'
const HOVERABLE = 'a[href], button, [role="button"], input[type="range"], summary'

let raf = 0
let last = 0
let startedAt = 0
let target: Theme = 'light'
let applied = false
let announce: HTMLElement | null = null

function setPhase(p: ThemePhase) {
  if (anim.phase === p) return
  anim.phase = p
  if (p === 'none') delete root().dataset.tp
  else root().dataset.tp = p
}

function refreshState() {
  let s: AnimState = 'idle'
  switch (anim.phase) {
    case 'gather': s = 'theme-gather'; break
    case 'tornado': s = 'theme-tornado'; break
    case 'transform': s = 'theme-transform'; break
    case 'reveal': case 'arrive': s = 'theme-reveal'; break
    default:
      if (anim.hoverActive && anim.hover > 0.05) s = 'hover-spiral'
      else if (performance.now() - anim.lastRippleAt < 1500) s = 'ground-ripple'
      else if (anim.cursorSpeed > 1.2) s = 'pointer-breeze'
  }
  if (s !== anim.state) { anim.state = s; root().dataset.anim = s }
}
/** Called by the scene each frame (cheap string compare) so pointer-breeze / ground-ripple reflect reality. */
export const syncAnimState = refreshState

function setInert(on: boolean) {
  for (const el of document.querySelectorAll<HTMLElement>('.projects, .about, .header, .script')) {
    if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert')
  }
}

function say(msg: string) {
  announce ??= document.getElementById('announce')
  if (announce) announce.textContent = msg
}

function updateHoverPoint() {
  const el = document.querySelector<HTMLElement>('[data-hover-el]')
  if (!el) return
  const r = el.getBoundingClientRect()
  anim.hoverX = r.left + r.width / 2
  anim.hoverY = r.top + r.height / 2
}

function loop(now: number) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
  last = now
  let alive = false

  // ── theme timeline ───────────────────────────────────────────────────────────────────────────
  if (anim.busy) {
    const s = timelineScale()
    const t = (now - startedAt) / 1000
    const e = themeEnvelopes(t, s)
    anim.themeSpiral = e.themeSpiral; anim.tornado = e.tornado; anim.disperse = e.disperse; anim.veil = e.veil
    root().style.setProperty('--veil', (e.veil * 0.85).toFixed(3))
    const ph = phaseAt(t, s)
    setPhase(ph)
    if (!applied && t >= TIMELINE.transform * s) { // the change happens *behind* the tornado
      applied = true
      setTheme(target)
      say(target === 'dark' ? 'Dark theme on' : 'Light theme on')
    }
    if (ph === 'none') finishTransition()
    else alive = true
  }

  // ── hover spiral (suppressed while the theme transition owns the scene) ─────────────────────────
  if (anim.hoverActive) updateHoverPoint()
  const want = anim.hoverActive && !anim.busy ? HOVER_MAX : 0
  const k = 1 - Math.exp(-dt * (want > anim.hover ? 2.4 : 1.7)) // ease in quickly, disperse gently
  anim.hover += (want - anim.hover) * k
  if (Math.abs(want - anim.hover) < 0.002) anim.hover = want
  else alive = true
  if (anim.hoverActive) alive = true

  anim.spiral = Math.max(anim.hover, anim.themeSpiral)
  refreshState()
  raf = alive ? requestAnimationFrame(loop) : 0
}

function wake() {
  if (raf) return
  last = performance.now()
  raf = requestAnimationFrame(loop)
}

/** Safety nets: timers still fire in background tabs, so the UI can never stay locked if rAF is suspended. */
let watchdog = 0
function completeNow() {
  if (!anim.busy) return
  if (!applied) { applied = true; setTheme(target); say(target === 'dark' ? 'Dark theme on' : 'Light theme on') }
  finishTransition()
}

function finishTransition() {
  window.clearTimeout(watchdog)
  anim.busy = false
  anim.themeSpiral = anim.tornado = anim.disperse = anim.veil = 0
  root().style.setProperty('--veil', '0')
  setPhase('none')
  setInert(false)
  // keep keyboard users where they were: the toggle lives in the (previously inert) header
  document.querySelector<HTMLElement>('.themeToggle')?.focus({ preventScroll: true })
}

/**
 * Starts the floral-tornado theme change. Re-entrant calls while a transition is running are ignored (never queued
 * into overlapping animations). Returns whether a transition started.
 */
export function requestThemeChange(next?: Theme): boolean {
  if (anim.busy) return false
  target = next ?? (themeStore.get() === 'light' ? 'dark' : 'light')
  if (target === themeStore.get()) return false

  if (motionLevel() !== 'full') {
    // Calm / still motion: a short crossfade (sky/colours/scene already ease via CSS + palette), no sliding, no tornado.
    anim.busy = true
    setTheme(target)
    say(target === 'dark' ? 'Dark theme on' : 'Light theme on')
    window.setTimeout(() => { anim.busy = false }, 650)
    return true
  }
  anim.busy = true
  applied = false
  anim.hoverActive = false
  startedAt = performance.now()
  setInert(true)
  setPhase('gather')
  wake()
  window.clearTimeout(watchdog)
  watchdog = window.setTimeout(completeNow, (TIMELINE.end * timelineScale() + 1.5) * 1000)
  return true
}

/** Pointer/focus listeners for the hover spiral and ground clicks. Idempotent; works without WebGL. */
let installed = false
export function installInteractions() {
  if (installed || typeof document === 'undefined') return
  installed = true

  const enter = (el: Element | null) => {
    const h = el?.closest<HTMLElement>(HOVERABLE) ?? null
    document.querySelector('[data-hover-el]')?.removeAttribute('data-hover-el')
    if (!h) { anim.hoverActive = false; wake(); return }
    h.setAttribute('data-hover-el', '')
    anim.hoverActive = true
    updateHoverPoint()
    wake()
  }
  document.addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') enter(e.target as Element) }, { passive: true })
  document.addEventListener('pointerout', (e) => {
    if (e.pointerType === 'touch') return
    const to = e.relatedTarget as Element | null
    if (!to || !to.closest(HOVERABLE)) enter(null)
  }, { passive: true })
  // keyboard users get the same response as hover users
  document.addEventListener('focusin', (e) => { if ((e.target as Element).matches?.(':focus-visible')) enter(e.target as Element) })
  document.addEventListener('focusout', () => enter(null))

  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || anim.busy) return
    const t = e.target as Element | null
    if (t?.closest(INTERACTIVE)) return // never react to clicks on controls
    const slot = anim.clicks.find((c) => !c.pending)
    if (!slot) return
    slot.x = e.clientX; slot.y = e.clientY; slot.pending = true
    anim.lastRippleAt = performance.now()
    wake()
  }, { passive: true })

  // Dev/QA only: lets automation advance the timeline when the host suspends requestAnimationFrame (hidden panes).
  if (import.meta.env.DEV) window.addEventListener('portfolio:tick', () => loop(performance.now()))

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) completeNow() // animation is paused while hidden: land in the finished state rather than mid-air
    else wake()
  })
}
