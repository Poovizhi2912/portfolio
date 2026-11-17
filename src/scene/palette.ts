import { Color } from 'three'
import type { Theme } from '../lib/theme'

export interface ScenePalette {
  ambient: Color
  ambientIntensity: number
  key: Color
  keyIntensity: number
  rim: Color
  rimIntensity: number
  petal: Color
  petalEmissive: Color
  petalEmissiveIntensity: number
  ring: Color
  ringOpacity: number
  glint: Color
  /** Meadow: blade root / blade tip / the ground between the blades. Flowers reuse the petal colour. */
  grassBase: Color
  grassTip: Color
  meadow: Color
  /** Multiplier applied to the (unlit) character texture. */
  charTint: Color
  /** 0 = original flower colours, 1 = flowers recoloured to blue. */
  blue: number
}

const c = (hex: string) => new Color(hex)

export const PALETTES: Record<Theme, ScenePalette> = {
  light: {
    ambient: c('#ffffff'), ambientIntensity: 1.15,
    key: c('#fff6ee'), keyIntensity: 1.6,
    rim: c('#bfe3ff'), rimIntensity: 0.9,
    petal: c('#fcd3df'), petalEmissive: c('#ffb8cf'), petalEmissiveIntensity: 0.22,
    ring: c('#ffffff'), ringOpacity: 0.65,
    glint: c('#ffffff'),
    grassBase: c('#79b992'), grassTip: c('#d9efc6'), meadow: c('#a9d6b4'),
    charTint: c('#ffffff'), blue: 0,
  },
  dark: {
    ambient: c('#6f8fd6'), ambientIntensity: 0.55,
    key: c('#bcd2ff'), keyIntensity: 1.0,
    rim: c('#4d8dff'), rimIntensity: 1.4,
    petal: c('#4ea6ff'), petalEmissive: c('#1e6fe0'), petalEmissiveIntensity: 0.55,
    ring: c('#4c8dff'), ringOpacity: 0.75,
    glint: c('#6fb0ff'),
    grassBase: c('#0a3a63'), grassTip: c('#3f9fd8'), meadow: c('#0a2c58'),
    charTint: c('#d3defa'), blue: 1,
  },
}
