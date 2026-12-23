import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Calls to /api go to the FastAPI backend running on your laptop
    proxy: { '/api': 'http://localhost:8000' },
  },
})
