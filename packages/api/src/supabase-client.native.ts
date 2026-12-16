// Polyfill ANTES do supabase-js: o URLSearchParams do React Native 0.74 não
// implementa set/get/delete ("URLSearchParams.set is not implemented"), e o
// postgrest-js usa searchParams.set('select', ...) em toda consulta.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@cinefolify/core/db.types';

// Versão NATIVA (Expo). Metro escolhe este arquivo pela condição "react-native".

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Sem storage o supabase-js guarda a sessão só em memória no RN:
    // o login se perdia toda vez que o app fechava.
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // No nativo não existe URL da página; o callback é tratado em app/auth/callback.tsx
    detectSessionInUrl: false,
    // PKCE: o link do email / OAuth volta com ?code=, trocado por sessão no app
    flowType: 'pkce',
  },
});

// Renovação do token só com o app em primeiro plano (recomendação do Supabase para RN)
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

export type SupabaseClient = typeof supabase;
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type Insert<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert'];
export type Update<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update'];
