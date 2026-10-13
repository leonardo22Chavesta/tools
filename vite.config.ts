import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// /api/* se redirige a json-server (puerto 3001)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
