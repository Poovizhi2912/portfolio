import { createStore } from './store'

export type ViewMode = 'hero' | 'showcase'

/** Showcase is only entered via openShowcase() (View all projects); never from URL hash. */
export const viewModeStore = createStore<ViewMode>('hero')

function applyView(mode: ViewMode) {
  if (mode === 'showcase') document.documentElement.dataset.view = 'showcase'
  else delete document.documentElement.dataset.view
}

export function initViewMode() {
  viewModeStore.set('hero')
  applyView(viewModeStore.get())
  viewModeStore.subscribe(() => applyView(viewModeStore.get()))
}

export function openShowcase() {
  viewModeStore.set('showcase')
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.getElementById('showcase')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  })
}

export function closeShowcase() {
  window.scrollTo({ top: 0, behavior: 'auto' })
  viewModeStore.set('hero')
}