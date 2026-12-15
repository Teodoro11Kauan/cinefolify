// Atualiza títulos que estão há mais de 7 dias sem sincronizar (os mais
// populares primeiro) e limpa o cache vencido do proxy.
//
// Só roda com o segredo do cron (TMDB_SYNC_SECRET):
//   curl -X POST "$SUPABASE_URL/functions/v1/tmdb-sync?limit=40" \
//     -H "Authorization: Bearer $TMDB_SYNC_SECRET"
// Para rodar todo dia, agende com pg_cron + pg_net (ver supabase/functions/README.md).

import { adminClient, bearerMatches } from '../_shared/admin.ts';
import { corsHeaders, json } from '../_shared/cors.ts';
import { tmdbGet, tmdbToTitleRow } from '../_shared/tmdb.ts';

const STALE_DAYS = 7;
const CONCURRENCY = 4;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  if (!bearerMatches(req, Deno.env.get('TMDB_SYNC_SECRET'))) return json({ error: 'Não autorizado.' }, 401);

  const db = adminClient();
  if (!db) return json({ error: 'Falta a chave de servidor (SB_SECRET_KEY ou SUPABASE_SERVICE_ROLE_KEY).' }, 500);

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
