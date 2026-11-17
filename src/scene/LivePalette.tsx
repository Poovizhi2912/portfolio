import { createContext, useContext, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PALETTES, type ScenePalette } from './palette'
import { themeStore } from '../lib/theme'

const Ctx = createContext<ScenePalette | null>(null)
export const useLivePalette = () => useContext(Ctx)!

const clonePalette = (p: ScenePalette): ScenePalette => ({
  ...p,
  ambient: p.ambient.clone(), key: p.key.clone(), rim: p.rim.clone(), petal: p.petal.clone(),
  petalEmissive: p.petalEmissive.clone(), ring: p.ring.clone(), glint: p.glint.clone(),
  grassBase: p.grassBase.clone(), grassTip: p.grassTip.clone(), meadow: p.meadow.clone(),
  charTint: p.charTint.clone(),
})

const NUMS = ['ambientIntensity', 'keyIntensity', 'rimIntensity', 'petalEmissiveIntensity', 'ringOpacity', 'blue'] as const
const COLORS = ['ambient', 'key', 'rim', 'petal', 'petalEmissive', 'ring', 'glint', 'grassBase', 'grassTip', 'meadow', 'charTint'] as const

/**
 * Holds a mutable palette that eases toward the active theme, giving the 3D scene the same soft
 * transition as the CSS. Mounted before the other scene components so they read fresh values.
 */
export function PaletteProvider({ children }: { children: React.ReactNode }) {
  const invalidate = useThree((s) => s.invalidate)
  const live = useMemo(() => clonePalette(PALETTES[themeStore.get()]), [])

  useFrame((_, delta) => {
    const target = PALETTES[themeStore.get()]
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 5)
    let settling = false
    for (const key of COLORS) {
      const c = live[key], t = target[key]
      if (Math.abs(c.r - t.r) + Math.abs(c.g - t.g) + Math.abs(c.b - t.b) > 0.004) { c.lerp(t, k); settling = true } else c.copy(t)
    }
    for (const key of NUMS) {
      const diff = target[key] - live[key]
      if (Math.abs(diff) > 0.002) { live[key] += diff * k; settling = true } else live[key] = target[key]
    }
    // In demand-rendering mode keep frames coming until the transition has finished.
    if (settling) invalidate()
  })

  return <Ctx.Provider value={live}>{children}</Ctx.Provider>
}
