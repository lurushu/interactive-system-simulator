import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // Core katmanı tarayıcısız test edilir: DOM yok, saf Node ortamı.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
