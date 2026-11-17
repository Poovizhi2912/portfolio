import { useMemo } from 'react'
import { Box3, Group, Vector3 } from 'three'
import { assets } from '../config/assets'
import { useModel } from './useModel'

/** Optional decorative lotus blooms near the floor. Off by default (CC BY-NC licence, very heavy mesh). */
export function Lotus() {
  const cfg = assets.lotus
  const { gltf } = useModel(cfg.url, cfg.enabled)
  const blooms = useMemo(() => {
    if (!gltf) return []
    const box = new Box3().setFromObject(gltf.scene)
    const size = box.getSize(new Vector3())
    const s = cfg.height / Math.max(size.y, 1e-6)
    return cfg.positions.map((p, i) => {
      const g = new Group()
      // Clones share geometry and materials; no duplicated GPU buffers.
      const c = gltf.scene.clone(true)
      c.position.set(0, -box.min.y, 0)
      g.add(c)
      g.scale.setScalar(s * (i === 0 ? 1 : 0.85))
      g.position.set(...p)
      g.rotation.y = i * 1.7
      return g
    })
  }, [gltf, cfg.height, cfg.positions])
  return <>{blooms.map((b, i) => <primitive key={i} object={b} />)}</>
}
