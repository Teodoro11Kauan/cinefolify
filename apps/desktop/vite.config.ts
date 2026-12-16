import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync } from 'fs';

export default defineConfig(({ mode }) => {
  // O código compartilhado (packages/api) lê process.env.EXPO_PUBLIC_*, que só
  // existe no Expo. Aqui as chaves do .env do desktop são entregues com esses nomes.
  const env = loadEnv(mode, __dirname, '');
  const pick = (...keys: string[]) => keys.map((k) => env[k]).find(Boolean) ?? '';
  const shared = {
    EXPO_PUBLIC_SUPABASE_URL: pick('EXPO_PUBLIC_SUPABASE_URL', 'VITE_SUPABASE_URL', 'SUPABASE_URL'),
    EXPO_PUBLIC_SUPABASE_ANON_KEY: pick('EXPO_PUBLIC_SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY'),
    EXPO_PUBLIC_TMDB_API_KEY: pick('EXPO_PUBLIC_TMDB_API_KEY', 'VITE_TMDB_API_KEY', 'TMDB_API_KEY'),
    EXPO_PUBLIC_TMDB_IMAGE_BASE_URL: pick('EXPO_PUBLIC_TMDB_IMAGE_BASE_URL', 'VITE_TMDB_IMAGE_BASE_URL', 'TMDB_IMAGE_BASE_URL'),
    EXPO_PUBLIC_TMDB_PROXY_URL: pick('EXPO_PUBLIC_TMDB_PROXY_URL', 'VITE_TMDB_PROXY_URL'),
    EXPO_PUBLIC_GOOGLE_AUTH: pick('EXPO_PUBLIC_GOOGLE_AUTH', 'VITE_GOOGLE_AUTH'),
    EXPO_PUBLIC_CONTACT_EMAIL: pick('EXPO_PUBLIC_CONTACT_EMAIL', 'VITE_CONTACT_EMAIL'),
  };
  // Versão única do app desktop: a do tauri.conf.json (a que vai no instalador)
  const tauriConf = JSON.parse(readFileSync(path.resolve(__dirname, 'src-tauri/tauri.conf.json'), 'utf8')) as { version: string };
  const define = {
    ...Object.fromEntries(Object.entries(shared).map(([k, v]) => [`process.env.${k}`, JSON.stringify(v)])),
    __APP_VERSION__: JSON.stringify(tauriConf.version),
  };

  return {
  define,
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
    // apps/desktop/dist: é o frontendDist do tauri.conf.json
    outDir: 'dist',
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
};
});
