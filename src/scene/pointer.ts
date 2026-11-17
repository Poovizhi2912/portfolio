/**
 * Pointer state shared with the scene. It is a plain mutable object, never React state, so pointer movement causes
 * zero re-renders. Listeners are passive and attached to `window` (the canvas itself has pointer-events: none), so
 * they can never block clicks, selection, keyboard focus or touch scrolling on the HTML above/below.
 */
export const pointer = { x: 0, y: 0, inside: false }

/** Bounds of the stage element in client pixels (refreshed once per frame by the scene: cheap, no allocation). */
export const stageRect = { l: 0, t: 0, w: 1, h: 1, el: null as HTMLElement | null }

export function refreshStageRect() {
  const el = stageRect.el
  if (!el) return
  const r = el.getBoundingClientRect()
  stageRect.l = r.left; stageRect.t = r.top; stageRect.w = Math.max(1, r.width); stageRect.h = Math.max(1, r.height)
}

export function attachPointer(target: HTMLElement): () => void {
  stageRect.el = target
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return // touch devices get an autonomous breeze instead
    refreshStageRect()
    pointer.x = ((e.clientX - stageRect.l) / stageRect.w) * 2 - 1
    pointer.y = -(((e.clientY - stageRect.t) / stageRect.h) * 2 - 1)
    pointer.inside = true
  }
  const onLeave = () => { pointer.inside = false }
  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave, { passive: true })
  window.addEventListener('blur', onLeave)
  return () => {
    window.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    window.removeEventListener('blur', onLeave)
    pointer.inside = false
    if (stageRect.el === target) stageRect.el = null
  }
}
