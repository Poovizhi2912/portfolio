import { createStore } from './store'

export type AssetStatus = 'loading' | 'ready' | 'missing'

/** Shared between the R3F scene and the HTML layer (loading hint, canvas reveal, fallbacks). */
export const sceneStore = createStore<{ character: AssetStatus; webgl: boolean }>({
  character: 'loading',
  webgl: true,
})
