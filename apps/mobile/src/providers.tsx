import { useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SupabaseProvider } from '@cinefolify/api/supabase-provider';
import { setKVStorage } from '@cinefolify/core/hooks';
import { ToastProvider } from '@cinefolify/ui';

// Rascunhos e buscas recentes ficam no AsyncStorage (no app não existe localStorage)
setKVStorage(AsyncStorage);

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5, // 5 min
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SupabaseProvider>
        <ToastProvider>{children}</ToastProvider>
      </SupabaseProvider>
    </QueryClientProvider>
  );
}
