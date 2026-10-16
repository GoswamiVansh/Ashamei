import { defineConfig, loadEnv, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { seoPlugin } from './seoPlugin.ts';

/** Keep development cookies on the browser's own host and port. */
export function localApiProxy(target: string): ProxyOptions {
  const targetOrigin = new URL(target).origin;
  return {
    target,
    changeOrigin: true,
    bypass(req, res) {
      const origin = req.headers.origin;
      if (origin) {
        let sameLocalOrigin = false;
        try {
          const source = new URL(origin);
          sameLocalOrigin = ['localhost', '127.0.0.1', '[::1]'].includes(source.hostname)
            && source.protocol === 'http:' && source.origin === origin
            && source.host === req.headers.host;
        } catch { /* Invalid browser origins must not be trusted by the proxy. */ }
        if (!sameLocalOrigin) {
          if (res) {
            res.statusCode = 403;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: false, message: 'Origin is not allowed by the development proxy.' }));
          }
          // Vite stops processing a string bypass when the response has ended.
          return req.url || '/';
        }
        // This is a loopback-only development bridge. Production nginx and the
        // API retain their existing origin allowlist and CSRF checks.
        req.headers.origin = targetOrigin;
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.DEV_API_TARGET || 'http://localhost:5000';
  return {
    plugins: [react(), tailwindcss(), seoPlugin(env.VITE_SITE_URL)],
    build: { manifest: true },
    server: {
      port: 5174,
      host: '127.0.0.1',
      proxy: {
        '/api': localApiProxy(target),
        '/uploads': localApiProxy(target),
      },
    },
  };
});
