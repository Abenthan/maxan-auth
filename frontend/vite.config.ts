import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiProxy = env.VITE_API_PROXY || 'http://auth-backend:3006'

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: true,
      port: 5175,
      strictPort: true,
      proxy: {
        '/api': apiProxy,
        '/health': apiProxy,
      },
    },
  }
})
