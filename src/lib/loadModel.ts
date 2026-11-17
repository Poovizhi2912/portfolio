import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { prefetchAsset } from './prefetch'

/**
 * Models are shipped as meshopt-compressed GLB with WebP textures (see scripts/optimize-character.mjs):
 * no Draco / Basis decoders to download, and the geometry stays tiny on the wire and on the GPU.
 */
let loader: GLTFLoader | undefined
const cache = new Map<string, Promise<GLTF | null>>()

/** Resolves to null (never rejects) when the model is missing or fails to parse. */
export function loadModel(url: string): Promise<GLTF | null> {
  let p = cache.get(url)
  if (!p) {
    p = (async () => {
      const buffer = await prefetchAsset(url)
      if (!buffer) return null
      try {
        loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
        return await loader.parseAsync(buffer, '')
      } catch (err) {
        console.warn(`[portfolio] Could not parse ${url}:`, err)
        return null
      }
    })()
    cache.set(url, p)
  }
  return p
}
