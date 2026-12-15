// Atualiza títulos que estão há mais de 7 dias sem sincronizar (os mais
// populares primeiro) e limpa o cache vencido do proxy.
//
// Só roda com a service role:
//   curl -X POST "$SUPABASE_URL/functions/v1/tmdb-sync?limit=40" \
//     -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY"
// Para rodar todo dia, agende com pg_cron + pg_net (ver supabase/functions/README.md).

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/cors.ts';
import { jwtRole, tmdbGet, tmdbToTitleRow } from '../_shared/tmdb.ts';

const STALE_DAYS = 7;
const CONCURRENCY = 4;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (jwtRole(req) !== 'service_role') return json({ error: 'Só a service role pode sincronizar.' }, 403);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) return json({ error: 'SUPABASE_URL/SERVICE_ROLE_KEY ausentes.' }, 500);
  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  const url = new URL(req.url);
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') ?? '40', 10) || 40));
  const cutoff = new Date(Date.now() - STALE_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data: stale, error } = await db
    .from('titles')
    .select('id, tmdb_id, type, title')
    .or(`updated_at.is.null,updated_at.lt.${cutoff}`)
    .order('popularity', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) return json({ error: error.message }, 500);

  const result = { checked: stale?.length ?? 0, updated: 0, failed: [] as { id: number; title: string; reason: string }[] };
  const queue = [...(stale ?? [])];

  async function worker() {
    for (let item = queue.shift(); item; item = queue.shift()) {
      try {
        const body = await tmdbGet(`/${item.type}/${item.tmdb_id}`, { language: 'pt-BR' });
        const row = tmdbToTitleRow(item.type as 'movie' | 'tv', JSON.parse(body));
        const { error: upErr } = await db
          .from('titles')
          .update({ ...row, updated_at: new Date().toISOString() })
          .eq('id', item.id);
        if (upErr) throw upErr;
        result.updated++;
      } catch (e) {
        result.failed.push({ id: item.id, title: item.title, reason: e instanceof Error ? e.message : String(e) });
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  // Cache do proxy vencido há mais de um dia
  const { count: purged } = await db
    .from('tmdb_cache')
    .delete({ count: 'exact' })
    .lt('expires_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

  return json({ ...result, purgedCache: purged ?? 0 });
});
