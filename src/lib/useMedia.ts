import { useSyncExternalStore } from 'react'
import { useMotion } from './motion'

export function useMedia(query: string, server = false): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
    () => server,
  )
}

/** True only for the "still" motion level: nothing moves on its own. (The OS setting merely picks the default level.) */
export const useReducedMotion = () => useMotion() === 'still'
/** True for "calm": gentle ambient motion and interactions, without the large effects. */
export const useCalmMotion = () => useMotion() === 'calm'
export const useCoarsePointer = () => useMedia('(pointer: coarse)')
