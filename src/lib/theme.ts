import { createStore } from './store'

export type Theme = 'light' | 'dark'

function read(): Theme {
  try {
    const t = localStorage.getItem('theme')
    if (t === 'light' || t === 'dark') return t
  } catch { /* storage unavailable */ }
  const onDoc = document.documentElement.getAttribute('data-theme')
  if (onDoc === 'light' || onDoc === 'dark') return onDoc
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const themeStore = createStore<Theme>(read())

function apply(t: Theme) {
  document.documentElement.setAttribute('data-theme', t)
  document.documentElement.style.backgroundColor = t === 'dark' ? '#071230' : '#cfe6f5'
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', t === 'dark' ? '#071230' : '#cfe8f7')
}
apply(themeStore.get())

export function setTheme(t: Theme) {
  themeStore.set(t)
  apply(t)
  try { localStorage.setItem('theme', t) } catch { /* ignore */ }
}

export const toggleTheme = () => setTheme(themeStore.get() === 'light' ? 'dark' : 'light')
