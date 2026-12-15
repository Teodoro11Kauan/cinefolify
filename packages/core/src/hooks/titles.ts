import type { Tables } from '@cinefolify/core/db.types';
import type { TMDBMovieDetails, TMDBTVDetails } from '@cinefolify/api/tmdb-client';

type TitleRow = Tables<'titles'>;

/** Converte detalhes do TMDB no formato da tabela `titles`. */
export function tmdbToTitleRow(
  type: 'movie' | 'tv',
  d: TMDBMovieDetails | TMDBTVDetails
): Omit<TitleRow, 'id' | 'updated_at'> {
  const movie = type === 'movie' ? (d as TMDBMovieDetails) : null;
  const tv = type === 'tv' ? (d as TMDBTVDetails) : null;
  return {
    tmdb_id: d.id,
    type,
    title: movie?.title ?? tv?.name ?? '',
    original_title: (d as any).original_title ?? (d as any).original_name ?? null,
    overview: d.overview || null,
    poster_path: d.poster_path ?? null,
    backdrop_path: d.backdrop_path ?? null,
    genres: (d.genres ?? []) as any,
    release_date: movie?.release_date || null,
    first_air_date: tv?.first_air_date || null,
    last_air_date: (tv as any)?.last_air_date || null,
    vote_average: d.vote_average ?? null,
    vote_count: d.vote_count ?? null,
    // Era NUMERIC(6,2) até a migration 20261215120000; o limite continua por compatibilidade
    popularity: d.popularity != null ? Math.min(d.popularity, 9999.99) : null,
    status: d.status ?? null,
    number_of_seasons: tv?.number_of_seasons ?? null,
    number_of_episodes: tv?.number_of_episodes ?? null,
    episode_run_time: tv?.episode_run_time ?? null,
    runtime: movie?.runtime ?? null,
    networks: (tv?.networks ?? []) as any,
    production_countries: (d.production_countries ?? []) as any,
    spoken_languages: (d.spoken_languages ?? []) as any,
    origin_country: d.origin_country ?? null,
    external_ids: (movie?.imdb_id ? { imdb_id: movie.imdb_id } : {}) as any,
    seasons: (tv?.seasons ?? []) as any,
  };
}
