import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API = process.env.VITE_PROXY_TARGET || 'http://localhost:5002';

export default defineConfig({
  plugins: [react()],
  // Garde la compatibilité avec les anciennes variables CRA (REACT_APP_API_URL)
  envPrefix: ['VITE_', 'REACT_APP_'],
  server: {
    port: 3000,
    proxy: {
      '/api': API,
      '/uploads': API,
    },
  },
  build: {
    // Le backend sert frontend/build en production
    outDir: 'build',
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
});
