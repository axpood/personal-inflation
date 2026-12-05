import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' makes asset paths relative, so the build works on GitHub Pages under /repository-name/.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: { include: ['tests/**/*.test.js'] },
})
