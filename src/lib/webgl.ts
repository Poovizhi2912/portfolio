export function hasWebGL(): boolean {
  // Dev-only switch to preview the static fallback: ?webgl=off
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('webgl') === 'off') return false
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
