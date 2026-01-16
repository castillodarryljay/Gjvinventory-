
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.API_KEY': JSON.stringify("GEMINI_API_KEY")
  },
  build: {
    outDir: 'dist'
  }
})
      