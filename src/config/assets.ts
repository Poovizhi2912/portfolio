/**
 * 3D asset integration points.
 *
 * Sketchfab only serves downloads to signed-in users, so the models are NOT bundled. Download each one
 * (glTF/GLB), optimise it (see README) and drop it at the path below. Missing files are handled gracefully.
 *
 * `rotationY` / `offset` let you correct orientation after the first load without touching any code.
 */
export interface ModelConfig {
  url: string
  enabled: boolean
}

export const assets = {
  character: {
    url: '/models/character.glb',
    enabled: true,
    /** Target height in scene units. The model is scaled uniformly (never stretched) to match. */
    height: 3.3,
    /** Radians. Most exports face +Z (toward the camera); try Math.PI if she faces away. */
    rotationY: 0,
    /** Extra shift after auto-centring, in scene units. */
    offset: [0, 0, 0] as [number, number, number],
    /**
     * The character model already holds a bouquet baked into its (unlit) texture. In the dark theme the flowers inside
     * this box (scene units, feet at y = 0, front = +z) are recoloured to blue and the rest of the model gets a cool tint.
     * Greens, the ribbon, white daisies, skin and hair are left alone by the shader.
     */
    bouquetRegion: { x: 0.62, y: [1.7, 2.95] as [number, number], zMin: -0.4 },
  },
  bouquet: {
    url: '/models/bouquet.glb',
    // Off: the character model already holds a bouquet. Enable only for a separate bouquet GLB.
    enabled: false,
    /** Used only when the character model does not already hold a bouquet. */
    height: 0.62,
    /** Position relative to the character, as fractions of character height. [x, y, z] */
    anchor: [0, 0.5, 0.1] as [number, number, number],
    rotation: [0.15, 0, 0] as [number, number, number],
  },
  lotus: {
    url: '/models/lotus.glb',
    // Lotus is licensed CC BY-NC (non-commercial) and is ~1.2M triangles. Disabled by default.
    enabled: false,
    height: 0.9,
    positions: [
      [-3.1, 0.15, 1.2],
      [3.3, 0.1, 1.0],
    ] as [number, number, number][],
  },
} as const
