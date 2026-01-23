import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    host: '10.28.1.51',
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://10.28.1.51:3002',
        changeOrigin: true,
        secure: false
      }
    }
  }
})