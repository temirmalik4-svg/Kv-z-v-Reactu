import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/ajax0': {
        target: 'https://crm.skch.cz',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})