import { supabase } from './supabase-client';

// Versão WEB (desktop). A nativa fica em auth-platform.native.ts.

export type AuthPath = 'auth/callback' | 'auth/reset';

/** URL para onde o Supabase manda o usuário depois do OAuth / link do email. */
export function authRedirectUrl(path: AuthPath): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/${path}`;
}

/**
 * No navegador o supabase-js já troca o ?code= da URL pela sessão ao iniciar
 * (detectSessionInUrl). Aqui só esperamos essa troca terminar.
 */
export async function completeAuthFromUrl(_url?: string): Promise<{ error: Error | null }> {
  const { data, error } = await supabase.auth.getSession();
  if (error) return { error };
  if (!data.session) return { error: new Error('Este link já foi usado ou expirou. Peça outro.') };
  return { error: null };
}

/** Redireciona para o Google; a volta cai em /auth/callback. */
export async function signInWithGoogle(): Promise<{ error: Error | null; cancelled?: boolean }> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: authRedirectUrl('auth/callback') },
  });
  return { error };
}
