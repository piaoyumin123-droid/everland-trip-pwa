import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const isDemo = mode === 'demo';
  return {
    base: isDemo ? './' : '/',
    plugins: [react(), tailwindcss()],
    build: isDemo
      ? {
          outDir: 'dist-demo',
          emptyOutDir: true,
          assetsDir: '',
          rollupOptions: {
            output: {
              entryFileNames: 'app.js',
              chunkFileNames: 'chunk-[name].js',
              assetFileNames: (info) =>
                info.name?.endsWith('.css') ? 'app.css' : '[name][extname]',
            },
          },
        }
      : undefined,
    server: {
      host: true,
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:3001',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://127.0.0.1:3001',
          changeOrigin: true,
        },
      },
    },
  };
});
