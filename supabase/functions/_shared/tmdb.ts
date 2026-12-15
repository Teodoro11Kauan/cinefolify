// Acesso ao TMDB do lado do servidor. A chave fica nos secrets da função:
//   supabase secrets set TMDB_API_KEY=<chave v3>        (ou)
//   supabase secrets set TMDB_READ_TOKEN=<token v4 de leitura>

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export class TmdbError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function buildQuery(params: Record<string, string>): string {
  return Object.entries(params)
    .filter(([, v]) => v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
}

/** GET no TMDB. Devolve o corpo como texto (o proxy repassa sem reparsear). */
export async function tmdbGet(path: string, params: Record<string, string>): Promise<string> {
  const apiKey = Deno.env.get('TMDB_API_KEY');
  const readToken = Deno.env.get('TMDB_READ_TOKEN');
  if (!apiKey && !readToken) throw new TmdbError(500, 'TMDB_API_KEY/TMDB_READ_TOKEN não configurado na função.');

  const query = buildQuery(readToken ? params : { ...params, api_key: apiKey! });
  const res = await fetch(`${TMDB_BASE_URL}${path}?${query}`, {
    headers: {
      Accept: 'application/json',
      ...(readToken ? { Authorization: `Bearer ${readToken}` } : {}),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    let message = res.statusText;
    try {
      message = (JSON.parse(text) as { status_message?: string }).status_message ?? message;
    } catch {
      // corpo não é JSON
    }
    throw new TmdbError(res.status, message);
  }
  return text;
}

// deno-lint-ignore no-explicit-any
type AnyDetails = Record<string, any>;

/**
 * Mesmo mapeamento de packages/core/src/hooks/titles.ts (tmdbToTitleRow).
 * Mantenha os dois iguais.
 */
export function tmdbToTitleRow(type: 'movie' | 'tv', d: AnyDetails) {
  const movie = type === 'movie' ? d : null;
  const tv = type === 'tv' ? d : null;
  return {
    tmdb_id: d.id,
    type,
    title: movie?.title ?? tv?.name ?? '',
    original_title: d.original_title ?? d.original_name ?? null,
    overview: d.overview || null,
    poster_path: d.poster_path ?? null,
    backdrop_path: d.backdrop_path ?? null,
    genres: d.genres ?? [],
    release_date: movie?.release_date || null,
    first_air_date: tv?.first_air_date || null,
    last_air_date: tv?.last_air_date || null,
    vote_average: d.vote_average ?? null,
    vote_count: d.vote_count ?? null,
    popularity: d.popularity ?? null,
    status: d.status ?? null,
    number_of_seasons: tv?.number_of_seasons ?? null,
    number_of_episodes: tv?.number_of_episodes ?? null,
    episode_run_time: tv?.episode_run_time ?? null,
    runtime: movie?.runtime ?? null,
    networks: tv?.networks ?? [],
    production_countries: d.production_countries ?? [],
    spoken_languages: d.spoken_languages ?? [],
    origin_country: d.origin_country ?? null,
    external_ids: movie?.imdb_id ? { imdb_id: movie.imdb_id } : {},
    seasons: tv?.seasons ?? [],
  };
}

/** Papel do JWT (o gateway do Supabase já validou a assinatura). */
export function jwtRole(req: Request): string | null {
  const auth = req.headers.get('Authorization') ?? '';
  const token = auth.replace(/^Bearer\s+/i, '');
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return (JSON.parse(json) as { role?: string }).role ?? null;
  } catch {
    return null;
  }
}
