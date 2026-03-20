import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const useProxy = env.VITE_USE_PROXY === '1';
  const target = env.VITE_PROXY_TARGET || 'http://localhost:5000';

  return {
    resolve: {
      alias: {
        '@shared': path.resolve(__dirname, '../shared'),
      },
    },
    plugins: [react()],
    server: {
      port: 5173,
      proxy: useProxy
        ? {
            '/api': { target, changeOrigin: true },
          }
        : undefined,
    },
  };
});
