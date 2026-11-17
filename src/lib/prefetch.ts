/**
 * Starts downloading a model as soon as the app boots (before the 3D chunk or the canvas exist), so the file is
 * usually already in memory when the scene asks for it. No three.js here: this module stays in the tiny entry bundle.
 * Byte progress is folded into the splash "data" half.
 */
import { reportPreload } from './preloadProgress'

const pending = new Map<string, Promise<ArrayBuffer | null>>()
const portions = new Map<string, number>()

function publishData() {
  if (portions.size === 0) {
    reportPreload('data', 1)
    return
  }
  let sum = 0
  portions.forEach((value) => { sum += value })
  reportPreload('data', sum / portions.size)
}

function setPortion(url: string, value: number) {
  const next = Math.max(portions.get(url) ?? 0, Math.max(0, Math.min(1, value)))
  portions.set(url, next)
  publishData()
}

async function readBody(res: Response, url: string): Promise<ArrayBuffer> {
  const total = Number(res.headers.get('content-length')) || 0
  if (!res.body || total <= 0) {
    const buf = await res.arrayBuffer()
    setPortion(url, 1)
    return buf
  }
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    received += value.byteLength
    setPortion(url, received / total)
  }
  const buf = new Uint8Array(received)
  let offset = 0
  for (const chunk of chunks) {
    buf.set(chunk, offset)
    offset += chunk.byteLength
  }
  setPortion(url, 1)
  return buf.buffer
}

export function prefetchAsset(url: string): Promise<ArrayBuffer | null> {
  let p = pending.get(url)
  if (!p) {
    setPortion(url, 0)
    p = fetch(url)
      .then(async (res) => {
        // Vite/SPA hosts answer unknown paths with index.html (HTTP 200): treat that as "file not supplied".
        const type = res.headers.get('content-type') ?? ''
        if (!res.ok || type.includes('text/html')) {
          setPortion(url, 1)
          return null
        }
        return readBody(res, url)
      })
      .catch(() => {
        setPortion(url, 1)
        return null
      })
    pending.set(url, p)
  }
  return p
}
