/**
 * Optional ambient music. Independent of WebGL and of the scene.
 *  - File: public/audio/ambient-theme.mp3 or music.mp3 (locally supplied). A HEAD request checks that it exists WITHOUT downloading
 *    it; if it is missing the control simply does not render and nothing else changes.
 *  - Starts on its own once the file can play, fading in from silence. If the browser blocks autoplay, the first click or key press starts it.
 *  - Remembers volume + mute (localStorage). Mute eases out to silence; unmute eases back in.
 *  - Pauses when the tab is hidden and resumes when it is visible again (only if it was playing).
 */
import { createStore } from '../lib/store'

/** First existing file wins. Drop your track at any of these paths. */
export const AUDIO_SOURCES = ['/audio/ambient-theme.mp3', '/audio/music.mp3']
let audioSrc = AUDIO_SOURCES[0]

const FADE_IN_MS = 1200
const FADE_OUT_MS = 900

export interface AudioState {
  /** 'checking' until the HEAD request answers; the control renders only when 'yes'. */
  available: 'checking' | 'yes' | 'no'
  playing: boolean
  muted: boolean
  volume: number // 0..1
}

const KEY = 'audio-pref'
function readPref(): { volume: number; muted: boolean } {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (p && typeof p.volume === 'number') return { volume: Math.min(1, Math.max(0, p.volume)), muted: !!p.muted }
  } catch { /* storage unavailable or corrupt */ }
  return { volume: 0.5, muted: false }
}

export const audioStore = createStore<AudioState>({ available: 'checking', playing: false, ...readPref() })

let el: HTMLAudioElement | null = null
let fadeRaf = 0
let wasPlayingBeforeHide = false
let startLock = false
let gestureArmed = false
let onCanPlay: (() => void) | null = null

const effective = () => { const s = audioStore.get(); return s.muted ? 0 : s.volume }
function persist() {
  const { volume, muted } = audioStore.get()
  try { localStorage.setItem(KEY, JSON.stringify({ volume, muted })) } catch { /* ignore */ }
}

/** Flat at both ends so a fade neither jumps in nor cuts off. */
function easeInOut(k: number) {
  return k < 0.5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2
}

function fadeTo(target: number, ms: number, done?: () => void) {
  cancelAnimationFrame(fadeRaf)
  if (!el) return
  const a = el
  const from = a.volume
  const t0 = performance.now()
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms)
    a.volume = Math.min(1, Math.max(0, from + (target - from) * easeInOut(k)))
    if (k < 1) fadeRaf = requestAnimationFrame(step)
    else { fadeRaf = 0; done?.() }
  }
  fadeRaf = requestAnimationFrame(step)
}

function markMissing() {
  audioStore.set((s) => ({ ...s, available: 'no', playing: false }))
  console.info(`[portfolio] Ambient music disabled: add a file at public${AUDIO_SOURCES[0]}`)
}

function disarmGesture() {
  gestureArmed = false
  window.removeEventListener('pointerdown', onGesture, true)
  window.removeEventListener('keydown', onGesture, true)
}

function onGesture(e: Event) {
  const t = e.target
  // The mute button starts playback itself, inside its own click.
  if (t instanceof Element && t.closest('[data-audio-control]')) return
  disarmGesture()
  playAudio(true)
}

function armOnGesture() {
  if (gestureArmed) return
  gestureArmed = true
  window.addEventListener('pointerdown', onGesture, true)
  window.addEventListener('keydown', onGesture, true)
}

function ensureAudio(): HTMLAudioElement {
  if (el) return el
  const a = new Audio()
  a.loop = true
  a.preload = 'auto'
  a.volume = 0
  a.addEventListener('error', () => {
    if (onCanPlay) { a.removeEventListener('canplay', onCanPlay); onCanPlay = null }
    markMissing()
    if (el === a) el = null
  })
  a.src = audioSrc
  el = a
  return a
}

function dropReadyWait(a: HTMLAudioElement) {
  if (!onCanPlay) return
  a.removeEventListener('canplay', onCanPlay)
  onCanPlay = null
}

/** play() is called synchronously so a user gesture is still active when there is one. */
function beginPlayback() {
  const a = el
  if (!a || audioStore.get().available !== 'yes' || audioStore.get().playing || startLock) return
  startLock = true
  const muted = audioStore.get().muted
  a.volume = 0
  a.muted = muted
  a.play().then(() => {
    if (!el || audioStore.get().available !== 'yes') { a.pause(); return }
    audioStore.set((x) => ({ ...x, playing: true }))
    disarmGesture()
    const s = audioStore.get()
    // A mute click during play() already owns the ramp; don't restart it.
    if (s.muted) {
      if (fadeRaf) { cancelAnimationFrame(fadeRaf); fadeRaf = 0 }
      a.volume = 0
      a.muted = true
      return
    }
    a.muted = false
    if (!fadeRaf) fadeTo(s.volume, FADE_IN_MS)
  }).catch((err: unknown) => {
    audioStore.set((x) => ({ ...x, playing: false }))
    if (err instanceof DOMException && err.name === 'NotAllowedError') armOnGesture()
  }).finally(() => { startLock = false })
}

/** Call once at start-up. */
export async function initAudio() {
  let found = false
  for (const src of AUDIO_SOURCES) {
    try {
      const res = await fetch(src, { method: 'HEAD' })
      const type = res.headers.get('content-type') ?? ''
      if (res.ok && !type.includes('text/html')) { audioSrc = src; found = true; break }
    } catch { /* try the next candidate */ }
  }
  if (found) {
    audioStore.set((s) => ({ ...s, available: 'yes' }))
    playAudio(false)
  } else markMissing()

  document.addEventListener('visibilitychange', () => {
    if (!el) return
    if (document.hidden) {
      wasPlayingBeforeHide = audioStore.get().playing
      if (wasPlayingBeforeHide) el.pause()
    } else if (wasPlayingBeforeHide && audioStore.get().playing) {
      el.play().catch(() => audioStore.set((s) => ({ ...s, playing: false })))
    }
  })
}

/** `fromGesture` skips the canplay wait and calls play() inside the user's click or key press. */
export function playAudio(fromGesture = false) {
  if (audioStore.get().available !== 'yes' || audioStore.get().playing || startLock) return
  const a = ensureAudio()
  if (fromGesture || a.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
    dropReadyWait(a)
    beginPlayback()
    return
  }
  if (onCanPlay) return
  onCanPlay = () => beginPlayback()
  a.addEventListener('canplay', onCanPlay, { once: true })
}

export function pauseAudio() {
  if (!el || !audioStore.get().playing) return
  audioStore.set((x) => ({ ...x, playing: false }))
  const a = el
  fadeTo(0, FADE_OUT_MS, () => { if (!audioStore.get().playing) a.pause() })
}

export const toggleAudio = () => (audioStore.get().playing ? pauseAudio() : playAudio(true))

export function setVolume(v: number) {
  const volume = Math.min(1, Math.max(0, v))
  audioStore.set((s) => ({ ...s, volume, muted: volume === 0 ? s.muted : false }))
  persist()
  if (el && audioStore.get().playing) {
    if (!audioStore.get().muted) el.muted = false
    cancelAnimationFrame(fadeRaf)
    fadeRaf = 0
    el.volume = effective()
  }
}

export function toggleMute() {
  const nextMuted = !audioStore.get().muted
  audioStore.set((s) => ({ ...s, muted: nextMuted }))
  persist()
  if (audioStore.get().available !== 'yes') return

  const a = ensureAudio()
  if (!audioStore.get().playing) {
    // Start inside this click when autoplay has not begun. The fade waits until play() resolves
    // so the ramp lines up with the sound instead of finishing in silence.
    if (!startLock) playAudio(true)
    else if (!nextMuted) { a.volume = 0; a.muted = false }
    return
  }

  if (nextMuted) {
    // Stay unmuted while the level falls, then silence the element so it cannot pop back.
    a.muted = false
    fadeTo(0, FADE_OUT_MS, () => { if (el && audioStore.get().muted) el.muted = true })
  } else {
    a.volume = 0
    a.muted = false
    fadeTo(audioStore.get().volume, FADE_IN_MS)
  }
}
