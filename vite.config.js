import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
  build: {
    // MuPDF.js uses top-level await while initializing its WASM module, so the
    // bundle targets modern browsers rather than the default ES2020 baseline.
    target: 'esnext',
    chunkSizeWarningLimit: 1800,
  },
});
