import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The 3D stack (three + R3F) is only imported from the lazily-loaded scene module,
// so it lands in its own chunk automatically and the HTML content paints first.
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
})
