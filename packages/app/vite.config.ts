import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The built files are loaded from inside each app, so every path is relative.
export default defineConfig({ root: import.meta.dirname, base: './', plugins: [react()], build: { target: 'es2022', chunkSizeWarningLimit: 1_200 } })
