// Bakes per-vertex "secondary motion" weights into a custom _SWAY attribute (VEC4, uint8 normalised):
//   x = hair      (blonde hair hanging below the hat / ears; roots stay pinned, tips move most)
//   y = skirt     (dress below the waist; weight grows toward the hem, the legs are excluded)
//   z = ribbon    (teal ribbon hanging from the bouquet; grows away from the knot)
//   w = phase     (stable per-vertex random 0..1 so neighbouring strands/folds do not move in lock-step)
// The model has no skeleton, skin or animation, so these weights drive a vertex-shader displacement at runtime.
import sharp from 'sharp'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  let h = 0
  if (d > 1e-6) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: h * 60, s: mx < 1e-6 ? 0 : d / mx, v: mx }
}

export async function bakeSway(doc, textureImage, debug = false) {
  const { data, info } = await sharp(textureImage).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0]
  const node = doc.getRoot().listNodes().find((n) => n.getMesh())
  const m = node.getWorldMatrix()
  const pos = prim.getAttribute('POSITION'), uv = prim.getAttribute('TEXCOORD_0')
  const n = pos.getCount()
  const P = new Float32Array(n * 3)
  const tmp = [0, 0, 0]
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
  for (let i = 0; i < n; i++) {
    pos.getElement(i, tmp)
    const x = m[0] * tmp[0] + m[4] * tmp[1] + m[8] * tmp[2] + m[12]
    const y = m[1] * tmp[0] + m[5] * tmp[1] + m[9] * tmp[2] + m[13]
    const z = m[2] * tmp[0] + m[6] * tmp[1] + m[10] * tmp[2] + m[14]
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z)
  }
  const H = maxY - minY, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2
  const out = new Uint8Array(n * 4)
  const cols = debug ? new Uint8Array(n * 3) : null
  const st = { hair: 0, skirt: 0, ribbon: 0 }
  const uvv = [0, 0]
  for (let i = 0; i < n; i++) {
    uv.getElement(i, uvv)
    const px = clamp(Math.floor((uvv[0] % 1 + 1) % 1 * info.width), 0, info.width - 1)
    const py = clamp(Math.floor((uvv[1] % 1 + 1) % 1 * info.height), 0, info.height - 1)
    const o = (py * info.width + px) * 4
    const c = hsv(data[o] / 255, data[o + 1] / 255, data[o + 2] / 255)
    if (cols) { cols[i * 3] = data[o]; cols[i * 3 + 1] = data[o + 1]; cols[i * 3 + 2] = data[o + 2] }
    const h = (P[i * 3 + 1] - minY) / H            // 0 feet .. 1 hat
    const r = Math.hypot(P[i * 3] - cx, P[i * 3 + 2] - cz) / H
    const ax = Math.abs(P[i * 3] - cx) / H
    const front = (P[i * 3 + 2] - cz) / H

    // hair: blonde. (a) clearly warm-blonde hue + moderate saturation, or (b) pale highlights (hue beyond the skin range).
    // Flowers are far more saturated, skin is less saturated than strong blonde and sits at a lower hue.
    const strong = sstep(22, 29, c.h) * (1 - sstep(64, 74, c.h)) * sstep(0.26, 0.34, c.s) * (1 - sstep(0.50, 0.60, c.s))
    const pale = sstep(34, 40, c.h) * (1 - sstep(64, 74, c.h)) * sstep(0.10, 0.18, c.s) * (1 - sstep(0.26, 0.34, c.s))
    const gate = Math.max(strong, pale) * sstep(0.28, 0.40, c.v)
    // the bouquet sits in front of the chest: never treat it as hair
    const inBouquet = (1 - sstep(0.17, 0.23, ax)) * sstep(0.46, 0.52, h) * (1 - sstep(0.80, 0.86, h)) * sstep(0.02, 0.07, front)
    const hair = gate * (1 - inBouquet) * sstep(0.875, 0.68, h) * sstep(0.30, 0.42, h) * sstep(0.05, 0.12, r)

    // skirt: everything below the waist that is out from the body axis (legs sit inside r < 0.10)
    const skirt = (1 - hair) * Math.pow(sstep(0.50, 0.29, h), 1.15) * sstep(0.10, 0.22, r) * sstep(0.17, 0.25, h)

    // ribbon: teal, hanging in front of the body below the bouquet knot
    const teal = sstep(150, 170, c.h) * (1 - sstep(205, 220, c.h)) * sstep(0.28, 0.40, c.s)
    const ribbon = teal * sstep(0.60, 0.45, h) * sstep(0.30, 0.45, h) * (ax < 0.2 && front > -0.02 ? 1 : 0)

    const hash = Math.abs(Math.sin(P[i * 3] * 127.1 + P[i * 3 + 1] * 311.7 + P[i * 3 + 2] * 74.7) * 43758.5453) % 1
    out[i * 4] = Math.round(hair * 255); out[i * 4 + 1] = Math.round(skirt * 255); out[i * 4 + 2] = Math.round(ribbon * 255); out[i * 4 + 3] = Math.round(hash * 255)
    if (hair > 0.2) st.hair++; if (skirt > 0.2) st.skirt++; if (ribbon > 0.2) st.ribbon++
  }
  const acc = doc.createAccessor('sway').setType('VEC4').setArray(out).setNormalized(true)
  prim.setAttribute('_SWAY', acc)
  if (debug) return { ...st, total: n, height: H, P, out, cols, minY, cx, cz }
  return { ...st, total: n, height: H }
}
