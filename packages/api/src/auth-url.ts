/**
 * Lê os parâmetros que o Supabase devolve num link de autenticação
 * (OAuth, confirmação de email, troca de senha). Eles podem vir na query
 * (`?code=...`, fluxo PKCE) ou no fragmento (`#access_token=...`, fluxo implícito).
 *
 * Não usa URL/URLSearchParams: no React Native 0.74 eles são incompletos.
 */
export function parseAuthParams(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const hashAt = url.indexOf('#');
  const queryAt = url.indexOf('?');
  const query = queryAt >= 0 ? url.slice(queryAt + 1, hashAt > queryAt ? hashAt : undefined) : '';
  const fragment = hashAt >= 0 ? url.slice(hashAt + 1) : '';
  for (const part of [query, fragment]) {
    for (const pair of part.split('&')) {
      if (!pair) continue;
      const eq = pair.indexOf('=');
      const rawKey = eq >= 0 ? pair.slice(0, eq) : pair;
      const rawValue = eq >= 0 ? pair.slice(eq + 1) : '';
      try {
        out[decodeURIComponent(rawKey)] = decodeURIComponent(rawValue.replace(/\+/g, ' '));
      } catch {
        out[rawKey] = rawValue;
      }
    }
  }
  return out;
}

/** Mensagem legível para os erros mais comuns do Supabase Auth. */
export function authErrorMessage(error: { message?: string; code?: string; status?: number } | null | undefined): string {
  if (!error) return '';
  const msg = (error.message || '').toLowerCase();
  const code = error.code || '';
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) return 'Email ou senha não conferem.';
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) return 'Confirme seu email antes de entrar. O link está na sua caixa de entrada.';
  if (code === 'user_already_exists' || msg.includes('already registered')) return 'Já existe uma conta com esse email.';
  if (code === 'weak_password' || msg.includes('password should be')) return 'Senha fraca. Use pelo menos 8 caracteres, com letras e números.';
  if (code === 'over_email_send_rate_limit' || msg.includes('rate limit')) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.';
  if (code === 'same_password') return 'A nova senha precisa ser diferente da atual.';
  if (msg.includes('network') || msg.includes('fetch')) return 'Sem conexão com o servidor. Confira sua internet.';
  if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) return 'Login com Google ainda não foi ativado no servidor.';
  if (msg.includes('code verifier') || msg.includes('flow state')) return 'Este link já foi usado ou expirou. Peça outro.';
  return error.message || 'Algo deu errado. Tente de novo.';
}
