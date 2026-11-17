import { useEffect, useState } from 'react'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { loadModel } from '../lib/loadModel'
import type { AssetStatus } from '../lib/sceneState'

/** Loads an optional GLB. A missing/invalid file yields status "missing" - it never throws. */
export function useModel(url: string, enabled: boolean) {
  const [state, setState] = useState<{ status: AssetStatus; gltf: GLTF | null }>({
    status: enabled ? 'loading' : 'missing',
    gltf: null,
  })

  useEffect(() => {
    if (!enabled) return
    let alive = true
    loadModel(url).then((gltf) => {
      if (alive) setState(gltf ? { status: 'ready', gltf } : { status: 'missing', gltf: null })
    })
    return () => { alive = false }
  }, [url, enabled])

  return state
}
