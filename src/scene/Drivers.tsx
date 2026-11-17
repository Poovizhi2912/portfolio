import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { downgradeQuality, qualityStore } from '../lib/quality'

/** Drives frame production at a capped rate when the Canvas runs in demand mode (low-quality profile). */
export function FrameDriver({ active, fps }: { active: boolean; fps: number }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    if (!active || !fps) return
    let raf = 0
    let last = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last >= 1000 / fps - 3) { last = now; invalidate() }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [active, fps, invalidate])
  return null
}

/**
 * Watches real frame times. If the high profile cannot hold ~40fps for two consecutive windows
 * (after a warm-up for shader compilation / model upload), drop to the low profile for good.
 */
export function PerfMonitor() {
  const st = useRef({ start: 0, frames: 0, windowStart: 0, bad: 0 })
  useFrame(({ clock }) => {
    if (qualityStore.get().level === 'low') return
    const s = st.current
    const now = clock.elapsedTime
    if (!s.start) { s.start = now; s.windowStart = now + 4; return } // 4s warm-up
    if (now < s.windowStart) return
    s.frames++
    if (now - s.windowStart >= 2) {
      const fps = s.frames / (now - s.windowStart)
      s.bad = fps < 40 ? s.bad + 1 : 0
      s.frames = 0
      s.windowStart = now
      if (s.bad >= 2) downgradeQuality()
    }
  })
  return null
}
