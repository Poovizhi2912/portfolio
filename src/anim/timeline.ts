/** Pure timeline maths of the theme transition (no DOM, no imports): shared by the controller and the Node tests. */
export type ThemePhase = 'none' | 'gather' | 'tornado' | 'transform' | 'reveal' | 'arrive'

/** Seconds (high profile). The low profile runs the same timeline at 0.85x. */
export const TIMELINE = { tornado: 0.8, transform: 1.45, reveal: 2.1, arrive: 2.55, end: 3.5 }

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Envelopes (0..1) of the transition at time t (already scaled by `s`). */
export function themeEnvelopes(t: number, s = 1) {
  const rev = TIMELINE.reveal * s
  return {
    themeSpiral: smooth(0, 1.0 * s, t) * (1 - smooth(rev, rev + 0.7 * s, t)),
    tornado: smooth(0.55 * s, 1.7 * s, t) * (1 - smooth(rev, rev + 1.1 * s, t)),
    disperse: smooth(rev, rev + 0.25 * s, t) * (1 - smooth(rev + 0.25 * s, rev + 1.2 * s, t)),
    veil: smooth(0.7 * s, 1.5 * s, t) * (1 - smooth(rev + 0.1 * s, rev + 1.0 * s, t)),
  }
}

export function phaseAt(t: number, s = 1): ThemePhase {
  const T = TIMELINE
  if (t < T.tornado * s) return 'gather'
  if (t < T.transform * s) return 'tornado'
  if (t < T.reveal * s) return 'transform'
  if (t < T.arrive * s) return 'reveal'
  if (t < T.end * s) return 'arrive'
  return 'none'
}
