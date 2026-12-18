import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiProxy = env.VITE_API_PROXY || 'http://localhost:3006'
  // En Docker Desktop sobre Windows los cambios del host no llegan como eventos
  // al contenedor: docker-compose.dev.yml activa el sondeo con VITE_WATCH_POLLING.
  const watchPolling = env.VITE_WATCH_POLLING === 'true'

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: true,
      port: 5175,
      strictPort: true,
      watch: watchPolling ? { usePolling: true, interval: 300 } : undefined,
      proxy: {
        '/api': apiProxy,
        '/health': apiProxy,
      },
    },
  }
})
