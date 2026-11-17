import { createStore } from './store'

export type QualityLevel = 'high' | 'low'

export interface QualityProfile {
  level: QualityLevel
  petals: number
  maxDpr: number
  /** 0 = render every display frame, otherwise cap to this many fps. */
  fpsCap: number
  idleAnimation: boolean
  /** Extra petals that fly in during the theme tornado. */
  tornadoExtra: number
  /** 1 = full hair/cloth secondary motion (two wave terms), 0 = simplified (one). */
  clothDetail: number
  /** Grass blades / flowers in the meadow around the pool. */
  grassBlades: number
  grassFlowers: number
}

const PROFILES: Record<QualityLevel, QualityProfile> = {
  high: { level: 'high', petals: 70, maxDpr: 1.5, fpsCap: 0, idleAnimation: true, tornadoExtra: 100, clothDetail: 1, grassBlades: 3200, grassFlowers: 170 },
  low: { level: 'low', petals: 28, maxDpr: 1, fpsCap: 30, idleAnimation: true, tornadoExtra: 40, clothDetail: 0, grassBlades: 1100, grassFlowers: 55 },
}

/** Manual override: ?quality=high | ?quality=low */
const forcedLevel: QualityLevel | null = (() => {
  if (typeof location === 'undefined') return null
  const q = new URLSearchParams(location.search).get('quality')
  return q === 'high' || q === 'low' ? q : null
})()

/**
 * Conservative first guess. We do not trust GPU detection alone: weak CPUs, low memory,
 * phones and data-saver start on the low profile. (Motion preference is a separate axis: see lib/motion.ts.)
 * The runtime monitor can still downgrade a "high" start if frames are slow.
 */
function detect(): QualityLevel {
  if (typeof navigator === 'undefined') return 'low'
  if (forcedLevel) return forcedLevel
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  const coarse = matchMedia('(pointer: coarse)').matches
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  const cores = nav.hardwareConcurrency ?? 4
  const mem = nav.deviceMemory ?? 8
  if (coarse || small || cores <= 4 || mem <= 4 || nav.connection?.saveData) return 'low'
  return 'high'
}

export const qualityStore = createStore<QualityProfile>(PROFILES[detect()])
/** A profile forced via ?quality= is never auto-downgraded (handy for testing and demos). */
export const downgradeQuality = () => { if (!forcedLevel) qualityStore.set(PROFILES.low) }
