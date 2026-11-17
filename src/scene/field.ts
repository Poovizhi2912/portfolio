import { Vector4 } from 'three'

/** Shared by the ground shader and the grass blades so the two always agree. */
export const CLICK_SLOTS = 16
export const WRAP = 3600 // seconds; the wrapped wall clock used for click timing

/** The round grass field: it starts at the character's feet and fades out radially at the rim (world units, x/z plane). */
export const DISC = { cx: 0, cz: 0.0, r: 2.2 }

/** Ring buffer of recent ground clicks, read by the grass shader (a shock wave rolls through the blades). x, z, start time, amplitude. */
export const clickSlots: Vector4[] = Array.from({ length: CLICK_SLOTS }, () => new Vector4(0, 0, -100, 0))

/** Distance from the feet as a fraction of the field radius (0 at the feet, 1 at the rim). */
export const discRadius = (x: number, z: number) => Math.hypot(x - DISC.cx, z - DISC.cz) / DISC.r
