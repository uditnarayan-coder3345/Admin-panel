import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { handleAuthRequest } from './api/_lib/otp'

/**
 * Serves the /api/auth routes in dev exactly as the Vercel serverless
 * functions do in production (same shared handler).
 */
function apiDevServer(): Plugin {
  return {
    name: 'api-dev-server',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/auth/')) return next()
        try {
          const url = new URL(req.url, 'http://localhost')
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(chunk as Buffer)
          const request = new Request(url, {
            method: req.method,
            headers: { 'Content-Type': 'application/json' },
            body: ['POST', 'PUT', 'PATCH'].includes(req.method ?? '')
              ? Buffer.concat(chunks)
              : undefined,
          })
          const response = await handleAuthRequest(request)
          res.statusCode = response.status
          res.setHeader('Content-Type', 'application/json')
          res.end(await response.text())
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), apiDevServer()],
  server: {
    host: true,
    allowedHosts: true,
    port: 3000,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
        },
      },
    },
  },
  preview: {
    host: true,
    allowedHosts: true,
    port: 3000,
  },
})
