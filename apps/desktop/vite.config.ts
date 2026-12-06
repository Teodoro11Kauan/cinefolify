import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@cinefolify/core': path.resolve(__dirname, '../../packages/core/src'),
      '@cinefolify/ui': path.resolve(__dirname, '../../packages/ui/src'),
      '@cinefolify/api': path.resolve(__dirname, '../../packages/api/src'),
      '@cinefolify/config': path.resolve(__dirname, '../../packages/config'),
    },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    port: 1420,
    strictPort: true,
  },
  envPrefix: ['VITE_', 'TAURI_'],
  css: {
    postcss: path.resolve(__dirname, '../../packages/config/postcss.config.js'),
  },
});