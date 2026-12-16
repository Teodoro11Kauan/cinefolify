export { supabase } from './supabase-client';
export { GOOGLE_AUTH_ENABLED, SupabaseProvider, useAuth } from './supabase-provider';
export { authRedirectUrl, completeAuthFromUrl, signInWithGoogle } from './auth-platform';
export { parseAuthParams, authErrorMessage } from './auth-url';
export { tmdb, tmdbConfig, buildQuery } from './tmdb-client';
export type { TMDBConfig, TMDBMedia, TMDBMovie, TMDBTV, TMDBMovieDetails, TMDBTVDetails, TMDBSeason, TMDBEpisode, TMDBGenre, TMDBImage, TMDBPerson, TMDBVideo, TMDBWatchProviders } from './tmdb-client';
export type { SupabaseClient, Tables, Insert, Update } from './supabase-client';
