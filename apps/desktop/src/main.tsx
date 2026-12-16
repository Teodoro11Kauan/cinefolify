import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { MotionConfig } from 'motion/react';
import { ToastProvider } from '@cinefolify/ui';
import { SupabaseProvider } from '@cinefolify/api/supabase-provider';
import App from './App';
import { applyTheme, readThemePref, ThemeProvider } from './lib/theme';
// Fontes da marca: Poppins (texto/UI) + Comfortaa (títulos)
// Só o subconjunto latino (U+0000-00FF cobre ã, ç, é)
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/comfortaa/latin-500.css';
import '@fontsource/comfortaa/latin-700.css';
import './global.css';

// Tema aplicado antes do primeiro paint (sem piscar claro → escuro)
applyTheme(readThemePref());

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <SupabaseProvider>
        <ThemeProvider>
          {/* "user": segue o "reduzir movimento" do sistema em todas as animações do Motion */}
          <MotionConfig reducedMotion="user">
            <ToastProvider>
              <App />
            </ToastProvider>
          </MotionConfig>
        </ThemeProvider>
      </SupabaseProvider>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-right" />}
    </QueryClientProvider>
  </React.StrictMode>
);
