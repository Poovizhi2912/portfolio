type Part = 'data' | 'scene'

interface PreloadBridge {
  __preloadProgress?: (part: Part, value: number) => void
}

/** Reports 0–1 for one half of the splash (asset bytes, or the 3D scene becoming ready). */
export function reportPreload(part: Part, value: number) {
  const fn = (window as unknown as PreloadBridge).__preloadProgress
  if (fn) fn(part, Math.max(0, Math.min(1, value)))
}
