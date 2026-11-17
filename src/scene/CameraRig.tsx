import { useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import type { PerspectiveCamera } from 'three'
import { assets } from '../config/assets'

export const FOV = 30

/** Fraction of the canvas height the character should occupy / where her feet sit (from the top). */
const FILL = 0.77
const FEET_FROM_TOP = 0.855 // a little more water below the feet so the ripples have room
/** Approximate character width relative to her height (dress included). */
const WIDTH_RATIO = 0.8

/**
 * Frames the character without ever stretching her: the camera only moves. Wide canvases are limited by
 * height, tall/narrow ones (phones) by width, so the full dress always stays in view.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)

  useLayoutEffect(() => {
    const aspect = size.width / size.height
    const h = assets.character.height
    const visH = Math.max(h / FILL, (h * WIDTH_RATIO) / 0.86 / aspect)
    const dist = visH / 2 / Math.tan((FOV * Math.PI) / 360)
    camera.fov = FOV
    camera.near = 0.1
    camera.far = 80
    camera.position.set(0, (FEET_FROM_TOP - 0.5) * visH, dist)
    camera.rotation.set(0, 0, 0)
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, size, invalidate])

  return null
}
