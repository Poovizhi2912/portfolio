import { createStore } from './store'

export type ViewMode = 'hero' | 'showcase'

/** Showcase is only entered via openShowcase() (View all projects); never from URL hash. */
export const viewModeStore = createStore<ViewMode>('hero')

function applyDataset(mode: ViewMode) {
  if (mode === 'showcase') document.documentElement.dataset.view = 'showcase'
  else delete document.documentElement.dataset.view
}

export function initViewMode() {
  viewModeStore.set('hero')
  applyDataset(viewModeStore.get())
  viewModeStore.subscribe(() => applyDataset(viewModeStore.get()))
}

export function openShowcase() {
  viewModeStore.set('showcase')
  requestAnimationFrame(() => {
    document.getElementById('showcase')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

export function closeShowcase() {
  viewModeStore.set('hero')
  requestAnimationFrame(() => {
    document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}