import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';

/**
 * Cliente com acesso total ao banco, só para uso no servidor.
 *
 * Projetos com as chaves novas (`sb_secret_...`) podem guardar a secreta em
 * `SB_SECRET_KEY` (`supabase secrets set SB_SECRET_KEY=...`); sem ela, vale a
 * service role que o Supabase injeta nas funções.
 */
export function adminClient(): SupabaseClient | null {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SB_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Confere `Authorization: Bearer <segredo>` em tempo constante.
 *
 * As funções rodam com `verify_jwt = false` (as chaves `sb_publishable_` e
 * `sb_secret_` não são JWT, e o gateway recusaria as duas). Por isso a
 * autorização é feita aqui, com um segredo próprio, e nunca lendo o papel de
 * um JWT sem verificar a assinatura.
 */
export function bearerMatches(req: Request, secret: string | undefined): boolean {
  if (!secret) return false;
  const given = new TextEncoder().encode((req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, ''));
  const expected = new TextEncoder().encode(secret);
  let diff = given.length ^ expected.length;
  for (let i = 0; i < Math.max(given.length, expected.length); i++) {
    diff |= (given[i] ?? 0) ^ (expected[i] ?? 0);
  }
  return diff === 0;
}

/** Mantém a função viva até a promessa terminar, sem atrasar a resposta. */
export function runInBackground(task: Promise<unknown>) {
  const runtime = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
  if (runtime) runtime.waitUntil(task);
}
