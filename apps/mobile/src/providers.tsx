'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SupabaseProvider } from '@cinefolify/api/supabase-provider';
import { ToastProvider } from '@cinefolify/ui';
import { useState } from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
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