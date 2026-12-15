import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase-client';
import { parseAuthParams } from './auth-url';

// Versão NATIVA (Expo). Metro escolhe este arquivo no lugar de auth-platform.ts.

export type AuthPath = 'auth/callback' | 'auth/reset';

/**
 * No Expo Go vira exp://IP:8081/--/auth/callback; no app instalado,
 * cinefolify://auth/callback. As duas precisam estar liberadas em
 * Supabase > Authentication > URL Configuration > Redirect URLs.
 */
export function authRedirectUrl(path: AuthPath): string {
  return Linking.createURL(path);
}

/** Troca o code (PKCE) ou os tokens (fluxo implícito) do link pela sessão. */
export async function completeAuthFromUrl(url: string): Promise<{ error: Error | null }> {
  const params = parseAuthParams(url);
  if (params.error_description || params.error) {
    return { error: new Error(params.error_description || params.error) };
  }
  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) {
      // No Android o link pode ser tratado duas vezes (pelo navegador e pela rota).
      // Se a sessão já existe, o segundo erro não importa.
      const { data } = await supabase.auth.getSession();
      if (data.session) return { error: null };
    }
    return { error };
  }
  if (params.access_token && params.refresh_token) {
    const { error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    return { error };
  }
  const { data } = await supabase.auth.getSession();
  return { error: data.session ? null : new Error('Este link já foi usado ou expirou. Peça outro.') };
}

/** Abre o login do Google numa aba segura e volta para o app já logado. */
export async function signInWithGoogle(): Promise<{ error: Error | null; cancelled?: boolean }> {
  const redirectTo = authRedirectUrl('auth/callback');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data?.url) return { error: error ?? new Error('Não deu para abrir o Google.') };
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return { error: null, cancelled: true };
  return completeAuthFromUrl(result.url);
}
