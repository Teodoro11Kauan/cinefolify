import { createClient } from '@supabase/supabase-js';
import type { Database } from '@cinefolify/core/db.types';

// Versão WEB (desktop/Vite). O mobile usa supabase-client.native.ts
// (condição "react-native" no package.json).

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    // Volta do OAuth / link do email: o supabase-js troca o ?code= da URL pela sessão
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
});

// Tipos de conveniência
export type SupabaseClient = typeof supabase;
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type Insert<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert'];
export type Update<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update'];
