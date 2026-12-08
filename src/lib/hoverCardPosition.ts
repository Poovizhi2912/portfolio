const GAP = 14
const VIEWPORT_PAD = 12

/** Place the card beside the hovered project tile with a small gap; flip/clamp inside the viewport. */
export function hoverCardPosition(
  anchor: DOMRect,
  cardW: number,
  cardH: number,
): { left: number; top: number } {
  const vw = window.innerWidth
  const vh = window.innerHeight

  let left = anchor.right + GAP
  if (left + cardW > vw - VIEWPORT_PAD) {
    left = anchor.left - cardW - GAP
  }
  if (left < VIEWPORT_PAD) {
    left = Math.min(anchor.right + GAP, vw - cardW - VIEWPORT_PAD)
  }

  let top = anchor.top
  if (top + cardH > vh - VIEWPORT_PAD) {
    top = vh - cardH - VIEWPORT_PAD
  }
  if (top < VIEWPORT_PAD) {
    top = VIEWPORT_PAD
  }

  return { left: Math.round(left), top: Math.round(top) }
}