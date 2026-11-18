
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  server: {
    host: '0.0.0.0',
    port: 5173,
    open: true,

    proxy: {
      '/api': {
        target: 'https://aicloudetools.com',
        changeOrigin: true,
        secure: true,

        // Local development only: rewrite production cookies
        // so they can work on the local HTTP address.
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes) => {
            const cookies = proxyRes.headers['set-cookie']

            if (cookies) {
              proxyRes.headers['set-cookie'] = cookies.map((cookie) =>
                cookie
                  .replace(/;\s*Secure/gi, '')
                  .replace(/;\s*SameSite=None/gi, '; SameSite=Lax')
                  .replace(/;\s*Domain=[^;]+/gi, '')
              )
            }
          })
        },
      },
    },
  },
})
