import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PMREMGenerator, type AmbientLight, type DirectionalLight } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useLivePalette } from './LivePalette'

/** Soft ambient + one key + one cool rim. No shadow maps (kept cheap on purpose). */
export function Lights() {
  const live = useLivePalette()
  const amb = useRef<AmbientLight>(null)
  const key = useRef<DirectionalLight>(null)
  const rim = useRef<DirectionalLight>(null)

  useFrame(() => {
    if (!amb.current || !key.current || !rim.current) return
    amb.current.color.copy(live.ambient); amb.current.intensity = live.ambientIntensity
    key.current.color.copy(live.key); key.current.intensity = live.keyIntensity
    rim.current.color.copy(live.rim); rim.current.intensity = live.rimIntensity
  })

  return (
    <>
      <ambientLight ref={amb} />
      <directionalLight ref={key} position={[-2.5, 4.5, 6]} />
      <directionalLight ref={rim} position={[3.5, 3, -3]} />
    </>
  )
}

/** Small one-off image-based light so glossy materials on the character look natural. */
export function SoftEnvironment({ intensity = 0.35 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl)
    const rt = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = rt.texture
    scene.environmentIntensity = intensity
    invalidate()
    return () => { scene.environment = null; rt.dispose(); pmrem.dispose() }
  }, [gl, scene, intensity, invalidate])
  return null
}
