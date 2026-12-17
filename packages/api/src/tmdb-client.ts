const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

const apiKey = process.env.EXPO_PUBLIC_TMDB_API_KEY;
/**
 * Opcional: URL da Edge Function `tmdb` (supabase/functions/tmdb). Com ela, a
 * chave do TMDB fica só no servidor e as respostas ganham cache. Sem ela, o
 * app chama o TMDB direto com a chave pública (modo de desenvolvimento).
 */
const proxyUrl = process.env.EXPO_PUBLIC_TMDB_PROXY_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!apiKey && !proxyUrl) {
  console.warn('TMDB API Key not configured');
}

export interface TMDBConfig {
  baseUrl: string;
  imageBaseUrl: string;
  apiKey: string;
}

export const tmdbConfig: TMDBConfig = {
  baseUrl: TMDB_BASE_URL,
  imageBaseUrl: TMDB_IMAGE_BASE_URL,
  apiKey: apiKey || '',
};

/**
 * Monta a query string sem URL/URLSearchParams: no React Native 0.74
 * `URLSearchParams.set` lança "not implemented", e todo fetch do TMDB falhava no aparelho.
 */
export function buildQuery(params: Record<string, string | number | undefined | null>): string {
  return Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
}

async function tmdbFetch<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
  const query = { language: 'pt-BR', ...params };
  const response = proxyUrl
    ? await fetch(`${proxyUrl}?${buildQuery({ path: endpoint, ...query })}`, {
        headers: anonKey ? { apikey: anonKey, Authorization: `Bearer ${anonKey}` } : undefined,
      })
    : await fetch(`${TMDB_BASE_URL}${endpoint}?${buildQuery({ api_key: apiKey || '', ...query })}`);
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as { status_message?: string };
    throw new Error(`TMDB API Error: ${response.status} - ${error.status_message || response.statusText}`);
  }
  return response.json() as Promise<T>;
}

export const tmdb = {
  // Search
  searchMulti: (query: string, page = 1) =>
    tmdbFetch<{ results: TMDBMedia[]; page: number; total_pages: number; total_results: number }>(
      '/search/multi',
      { query, page: page.toString(), include_adult: 'false' }
    ),

  searchMovies: (query: string, page = 1) =>
    tmdbFetch<{ results: TMDBMovie[]; page: number; total_pages: number; total_results: number }>(
      '/search/movie',
      { query, page: page.toString(), include_adult: 'false' }
    ),

  searchTV: (query: string, page = 1) =>
    tmdbFetch<{ results: TMDBTV[]; page: number; total_pages: number; total_results: number }>(
      '/search/tv',
      { query, page: page.toString(), include_adult: 'false' }
    ),

  // Details
  getMovieDetails: (id: number) =>
    tmdbFetch<TMDBMovieDetails>(`/movie/${id}`, {
      append_to_response: 'credits,videos,images,recommendations,similar,watch/providers',
    }),

  getTVDetails: (id: number) =>
    tmdbFetch<TMDBTVDetails>(`/tv/${id}`, {
      append_to_response: 'credits,videos,images,recommendations,similar,watch/providers,aggregate_credits',
    }),

  getSeasonDetails: (tvId: number, seasonNumber: number) =>
    tmdbFetch<TMDBSeasonDetails>(`/tv/${tvId}/season/${seasonNumber}`),

  getEpisodeDetails: (tvId: number, seasonNumber: number, episodeNumber: number) =>
    tmdbFetch<TMDBEpisodeDetails>(`/tv/${tvId}/season/${seasonNumber}/episode/${episodeNumber}`),

  // Discover / Trending
  getTrending: (mediaType: 'movie' | 'tv' | 'all' = 'all', timeWindow: 'day' | 'week' = 'week') =>
    tmdbFetch<{ results: TMDBMedia[] }>(`/trending/${mediaType}/${timeWindow}`),

  getPopularMovies: (page = 1) =>
    tmdbFetch<{ results: TMDBMovie[]; page: number; total_pages: number }>('/movie/popular', { page: page.toString() }),

  getPopularTV: (page = 1) =>
    tmdbFetch<{ results: TMDBTV[]; page: number; total_pages: number }>('/tv/popular', { page: page.toString() }),

  getTopRatedMovies: (page = 1) =>
    tmdbFetch<{ results: TMDBMovie[]; page: number; total_pages: number }>('/movie/top_rated', { page: page.toString() }),

  getTopRatedTV: (page = 1) =>
    tmdbFetch<{ results: TMDBTV[]; page: number; total_pages: number }>('/tv/top_rated', { page: page.toString() }),

  getUpcomingMovies: (page = 1) =>
    tmdbFetch<{ results: TMDBMovie[]; page: number; total_pages: number }>('/movie/upcoming', { page: page.toString() }),

  getAiringTodayTV: (page = 1) =>
    tmdbFetch<{ results: TMDBTV[]; page: number; total_pages: number }>('/tv/airing_today', { page: page.toString() }),

  // Genres
  getMovieGenres: () => tmdbFetch<{ genres: TMDBGenre[] }>('/genre/movie/list'),
  getTVGenres: () => tmdbFetch<{ genres: TMDBGenre[] }>('/genre/tv/list'),

  // Images
  getMovieImages: (id: number) => tmdbFetch<{ backdrops: TMDBImage[]; posters: TMDBImage[] }>(`/movie/${id}/images`),
  getTVImages: (id: number) => tmdbFetch<{ backdrops: TMDBImage[]; posters: TMDBImage[] }>(`/tv/${id}/images`),

  // Helpers
  getImageUrl: (path: string | null, size: 'w92' | 'w154' | 'w185' | 'w342' | 'w500' | 'w780' | 'original' = 'w500') => {
    if (!path) return null;
    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
  },

  getBackdropUrl: (path: string | null, size: 'w300' | 'w780' | 'w1280' | 'original' = 'w1280') => {
    if (!path) return null;
    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
  },

  getProfileUrl: (path: string | null, size: 'w45' | 'w185' | 'h632' | 'original' = 'w185') => {
    if (!path) return null;
    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
  },
};

// Types (subset)
export interface TMDBGenre {
  id: number;
  name: string;
}

export interface TMDBImage {
  aspect_ratio: number;
  height: number;
  iso_639_1: string | null;
  file_path: string;
  vote_average: number;
  vote_count: number;
  width: number;
}

export interface TMDBMedia {
  id: number;
  media_type: 'movie' | 'tv' | 'person';
  title?: string;
  name?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count: number;
  popularity: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids: number[];
  origin_country?: string[];
}

export interface TMDBMovie extends TMDBMedia {
  media_type: 'movie';
  title: string;
  release_date: string;
  video: boolean;
  adult: boolean;
}

export interface TMDBTV extends TMDBMedia {
  media_type: 'tv';
  name: string;
  first_air_date: string;
  origin_country: string[];
}

export interface TMDBMovieDetails extends TMDBMovie {
  runtime: number | null;
  budget: number;
  revenue: number;
  status: string;
  tagline: string | null;
  homepage: string | null;
  imdb_id: string | null;
  production_companies: { id: number; name: string; logo_path: string | null; origin_country: string }[];
  production_countries: { iso_3166_1: string; name: string }[];
  spoken_languages: { english_name: string; iso_639_1: string; name: string }[];
  genres: TMDBGenre[];
  credits?: { cast: TMDBPerson[]; crew: TMDBPerson[] };
  videos?: { results: TMDBVideo[] };
  images?: { backdrops: TMDBImage[]; posters: TMDBImage[] };
  recommendations?: { results: TMDBMovie[] };
  similar?: { results: TMDBMovie[] };
  'watch/providers'?: TMDBWatchProviders;
}

export interface TMDBTVDetails extends TMDBTV {
  number_of_seasons: number;
  number_of_episodes: number;
  last_episode_to_air?: { season_number: number; episode_number: number } | null;
  episode_run_time: number[];
  status: string;
  tagline: string | null;
  homepage: string | null;
  type: string;
  networks: { id: number; name: string; logo_path: string | null; origin_country: string }[];
  production_companies: { id: number; name: string; logo_path: string | null; origin_country: string }[];
  production_countries: { iso_3166_1: string; name: string }[];
  spoken_languages: { english_name: string; iso_639_1: string; name: string }[];
  genres: TMDBGenre[];
  seasons: TMDBSeason[];
  credits?: { cast: TMDBPerson[]; crew: TMDBPerson[] };
  videos?: { results: TMDBVideo[] };
  images?: { backdrops: TMDBImage[]; posters: TMDBImage[] };
  recommendations?: { results: TMDBTV[] };
  similar?: { results: TMDBTV[] };
  aggregate_credits?: { cast: TMDBPerson[]; crew: TMDBPerson[] };
  'watch/providers'?: TMDBWatchProviders;
}

export interface TMDBSeason {
  air_date: string | null;
  episode_count: number;
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  vote_average: number;
}

export interface TMDBSeasonDetails extends TMDBSeason {
  episodes: TMDBEpisode[];
}

export interface TMDBEpisode {
  id: number;
  name: string;
  overview: string;
  vote_average: number;
  vote_count: number;
  air_date: string | null;
  episode_number: number;
  episode_type: string;
  production_code: string | null;
  runtime: number | null;
  season_number: number;
  show_id: number;
  still_path: string | null;
}

export interface TMDBEpisodeDetails extends TMDBEpisode {
  guest_stars: TMDBPerson[];
  crew: TMDBPerson[];
}

export interface TMDBPerson {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department: string;
  character?: string;
  job?: string;
  order?: number;
}

export interface TMDBVideo {
  iso_639_1: string;
  iso_3166_1: string;
  name: string;
  key: string;
  site: string;
  size: number;
  type: string;
  official: boolean;
  published_at: string;
  id: string;
}

export interface TMDBWatchProviders {
  results: Record<string, {
    link: string;
    flatrate?: { provider_id: number; provider_name: string; logo_path: string; display_priority: number }[];
    rent?: { provider_id: number; provider_name: string; logo_path: string; display_priority: number }[];
    buy?: { provider_id: number; provider_name: string; logo_path: string; display_priority: number }[];
  }>;
}