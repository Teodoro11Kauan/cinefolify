// Proxy do TMDB: esconde a chave, cacheia as respostas e segura abuso.
//
// Contrato (o mesmo de packages/api/src/tmdb-client.ts):
//   GET /functions/v1/tmdb?path=/movie/603&language=pt-BR
//   Headers: apikey + Authorization: Bearer <anon/publishable key>
//   Roda com verify_jwt = false (config.toml): a chave sb_publishable_ não é
//   JWT. É leitura pública; a proteção é a lista de caminhos e o limite por IP.
//
// Cache em duas camadas: memória da instância (rápido, some no cold start) e
// tabela public.tmdb_cache (migration 20261215130000), que só a service role lê.

import { adminClient, runInBackground } from '../_shared/admin.ts';
import { corsHeaders, json } from '../_shared/cors.ts';
import { TmdbError, tmdbGet } from '../_shared/tmdb.ts';

const ALLOWED_PATHS = [
  /^\/search\/(multi|movie|tv)$/,
  /^\/trending\/(all|movie|tv)\/(day|week)$/,
  /^\/(movie|tv)\/(popular|top_rated|upcoming|now_playing|airing_today|on_the_air)$/,
  /^\/genre\/(movie|tv)\/list$/,
  /^\/discover\/(movie|tv)$/,
  /^\/movie\/\d{1,9}$/,
  /^\/tv\/\d{1,9}$/,
  /^\/tv\/\d{1,9}\/season\/\d{1,4}$/,
  /^\/tv\/\d{1,9}\/season\/\d{1,4}\/episode\/\d{1,5}$/,
  /^\/(movie|tv)\/\d{1,9}\/(credits|videos|images|recommendations|similar|external_ids|watch\/providers)$/,
];

const ALLOWED_PARAMS = new Set([
  'language',
  'query',
  'page',
  'include_adult',
  'append_to_response',
  'region',
  'sort_by',
  'with_genres',
  'year',
  'primary_release_year',
  'first_air_date_year',
  'with_original_language',
  'vote_count.gte',
  'vote_average.gte',
]);

const HOUR = 60 * 60;

/** Quanto tempo cada tipo de resposta vale (segundos). */
function ttlFor(path: string): number {
  if (path.startsWith('/genre/')) return 7 * 24 * HOUR;
  if (path.startsWith('/search/')) return 6 * HOUR;
  if (path.startsWith('/trending/') || path.startsWith('/discover/')) return 6 * HOUR;
  if (/\/(popular|top_rated|upcoming|now_playing|airing_today|on_the_air)$/.test(path)) return 6 * HOUR;
  return 24 * HOUR; // detalhes, temporadas, elenco
}

// --- rate limit por IP (por instância; best effort) ---------------------------
const RATE_LIMIT = 120; // requisições
const RATE_WINDOW_MS = 60_000; // por minuto
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string, now: number): boolean {
  const entry = hits.get(ip);
  if (!entry || entry.reset <= now) {
    hits.set(ip, { count: 1, reset: now + RATE_WINDOW_MS });
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    }
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT;
}

// --- cache em memória (LRU simples) -------------------------------------------
const MEMORY_MAX = 500;
const memory = new Map<string, { body: string; expires: number }>();

function memoryGet(key: string, now: number): string | null {
  const hit = memory.get(key);
  if (!hit) return null;
  if (hit.expires <= now) {
    memory.delete(key);
    return null;
  }
  // reinsere para virar "mais recente"
  memory.delete(key);
  memory.set(key, hit);
  return hit.body;
}

function memorySet(key: string, body: string, expires: number) {
  memory.set(key, { body, expires });
  if (memory.size > MEMORY_MAX) memory.delete(memory.keys().next().value!);
}

// Sem chave de servidor o proxy funciona igual, só sem o cache em tabela
const db = adminClient();

function ok(body: string, ttl: number, cache: 'HIT' | 'MISS' | 'DB') {
  return new Response(body, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      // Clientes podem guardar por até 10 min; o resto do TTL fica no servidor
      'Cache-Control': `public, max-age=${Math.min(ttl, 600)}`,
      'X-Cache': cache,
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET') return json({ status_message: 'Use GET.' }, 405);

  const url = new URL(req.url);
  const path = url.searchParams.get('path') ?? '';
  if (!ALLOWED_PATHS.some((re) => re.test(path))) {
    return json({ status_message: 'Caminho do TMDB não permitido neste proxy.' }, 400);
  }

  const now = Date.now();
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'desconhecido';
  if (rateLimited(ip, now)) {
    return json({ status_message: 'Muitas buscas seguidas. Espere um minuto.' }, 429, { 'Retry-After': '60' });
  }

  const params: Record<string, string> = {};
  for (const [k, v] of url.searchParams) {
    if (ALLOWED_PARAMS.has(k) && v.length <= 200) params[k] = v;
  }
  if (!params.language) params.language = 'pt-BR';
  if (params.include_adult) params.include_adult = 'false';
  const key = `${path}?${Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&')}`;
  const ttl = ttlFor(path);

  const fromMemory = memoryGet(key, now);
  if (fromMemory) return ok(fromMemory, ttl, 'HIT');

  if (db) {
    const { data } = await db.from('tmdb_cache').select('body, expires_at').eq('key', key).maybeSingle();
    if (data && new Date(data.expires_at).getTime() > now) {
      const body = JSON.stringify(data.body);
      memorySet(key, body, new Date(data.expires_at).getTime());
      return ok(body, ttl, 'DB');
    }
  }

  try {
    const body = await tmdbGet(path, params);
    const expires = now + ttl * 1000;
    memorySet(key, body, expires);
    if (db) {
      // Responde já; a gravação termina em segundo plano
      runInBackground(
        Promise.resolve(
          db.from('tmdb_cache').upsert({ key, body: JSON.parse(body), expires_at: new Date(expires).toISOString() })
        ).then(({ error }) => {
          if (error) console.error('tmdb_cache upsert', error.message);
        })
      );
    }
    return ok(body, ttl, 'MISS');
  } catch (e) {
    const status = e instanceof TmdbError ? e.status : 502;
    const message = e instanceof Error ? e.message : 'Falha ao falar com o TMDB.';
    return json({ status_message: message }, status === 401 ? 500 : status);
  }
});
