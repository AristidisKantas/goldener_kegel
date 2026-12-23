import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // `npm run dev` + `npm run dev:server` (API on :3000)
    proxy: { '/api': 'http://localhost:3000' },
  },
})
