import { createStore } from './store'

/**
 * How much the experience moves.
 *  - full  : everything — ambient life, interactions, and the cinematic petal-tornado theme change.
 *  - calm  : gentle ambient life + interactions (floating petals, hair/cloth, ripples, hover spiral), but no tornado and
 *            no UI sliding; theme changes crossfade. This is the default when the OS asks for reduced motion.
 *  - still : nothing moves on its own (frozen petals, no ripples, no idle motion, no cursor response).
 * The OS "reduce motion" setting only picks the *default*; the header control lets the visitor choose, and the choice is remembered.
 */
export type MotionLevel = 'full' | 'calm' | 'still'
const ORDER: MotionLevel[] = ['full', 'calm', 'still']
const KEY = 'motion'

const osReduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

function initial(): MotionLevel {
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('motion') === 'full') return 'full'
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'full' || v === 'calm' || v === 'still') return v
  } catch { /* storage unavailable */ }
  return osReduced() ? 'calm' : 'full'
}

export const motionStore = createStore<MotionLevel>(initial())

const apply = (l: MotionLevel) => { document.documentElement.dataset.motion = l }
apply(motionStore.get())

export function setMotion(l: MotionLevel) {
  motionStore.set(l)
  apply(l)
  try { localStorage.setItem(KEY, l) } catch { /* ignore */ }
}

export const cycleMotion = () => setMotion(ORDER[(ORDER.indexOf(motionStore.get()) + 1) % ORDER.length])
export const motionLevel = () => motionStore.get()
export const useMotion = () => motionStore.use()
