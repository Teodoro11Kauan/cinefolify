import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { supabase } from '@cinefolify/api/supabase-client';
import { tmdb } from '@cinefolify/api/tmdb-client';
import type { Json, Tables, TablesInsert, TablesUpdate } from '@cinefolify/core/db.types';
import { countWatched, parseProgress, setEpisodes } from '@cinefolify/core/utils';
import type { TMDBMedia, TMDBMovieDetails, TMDBTVDetails, TMDBSeasonDetails, TMDBEpisodeDetails } from '@cinefolify/api/tmdb-client';

// ============================================================================
// Auth Hooks
// ============================================================================

export interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: {
    display_name?: string;
    username?: string;
    avatar_url?: string;
    [key: string]: any;
  };
  [key: string]: any;
}

export function useUser() {
  const { user, loading } = useAuth();
  return { user, loading };
}

export function useSession() {
  const { session, loading } = useAuth();
  return { session, loading };
}

function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  return { user, session, loading };
}

// ============================================================================
// Generic Supabase Query Hooks
// ============================================================================

// Recebe `unknown` e faz cast para T (vários selects usam embeds/aliases que
// o tipo gerado não descreve bem).
type SupabaseResult = PromiseLike<{ data: unknown; error: any }>;

export function useSupabaseQuery<T>(
  key: readonly unknown[],
  queryFn: () => SupabaseResult,
  options?: Omit<UseQueryOptions<T, Error>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await queryFn();
      if (error) throw error;
      return data as T;
    },
    ...options,
  });
}

export function useSupabaseMutation<T, TVariables, TContext = unknown>(
  mutationFn: (vars: TVariables) => SupabaseResult,
  options?: Omit<UseMutationOptions<T, Error, TVariables, TContext>, 'mutationFn'>
) {
  return useMutation<T, Error, TVariables, TContext>({
    mutationFn: async (vars: TVariables) => {
      const { data, error } = await mutationFn(vars);
      if (error) throw error;
      return data as T;
    },
    ...options,
  });
}

// ============================================================================
// Title Hooks
// ============================================================================

export type TitleRow = Tables<'titles'>;
export type UserTitleRow = Tables<'user_titles'>;

/** Nome exibível: a tabela `titles` guarda filmes e séries na coluna `title`. */
export function getTitleName(t: { title?: string | null; name?: string | null } | null | undefined): string {
  return t?.title || t?.name || '';
}

const TITLE_CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7; // 7 dias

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
    popularity: d.popularity != null ? Math.min(d.popularity, 9999.99) : null, // coluna NUMERIC(6,2)
    status: d.status ?? null,
    number_of_seasons: tv?.number_of_seasons ?? null,
    number_of_episodes: tv?.number_of_episodes ?? null,
    episode_run_time: tv?.episode_run_time ?? null,
    networks: (tv?.networks ?? []) as any,
    production_countries: (d.production_countries ?? []) as any,
    spoken_languages: (d.spoken_languages ?? []) as any,
    origin_country: d.origin_country ?? null,
    external_ids: (movie?.imdb_id ? { imdb_id: movie.imdb_id } : {}) as any,
    seasons: (tv?.seasons ?? []) as any,
  };
}

/** Título vindo do TMDB que ainda não foi gravado: `id` (interno) é null. */
export type ResolvedTitle = Omit<TitleRow, 'id'> & { id: number | null };

/**
 * Título pelo id do TMDB (`tmdbId`) + tipo. Lê do cache `titles`; se não
 * existir (ou tiver mais de 7 dias), busca no TMDB e grava via RPC
 * `upsert_title`. Se a gravação falhar (ex.: sem login), devolve os dados do
 * TMDB com `id: null`. Use `id` (interno) para user_titles/reviews/theories.
 */
export function useTitle(type: 'movie' | 'tv' | null, tmdbId: number | null) {
  return useQuery<ResolvedTitle | null, Error>({
    queryKey: ['title', type, tmdbId],
    enabled: !!tmdbId && !!type,
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data: cached, error } = await supabase
        .from('titles')
        .select('*')
        .eq('type', type!)
        .eq('tmdb_id', tmdbId!)
        .maybeSingle();
      if (error) throw error;

      const fresh =
        cached?.updated_at && Date.now() - new Date(cached.updated_at).getTime() < TITLE_CACHE_MAX_AGE_MS;
      if (cached && fresh) return cached;

      const details = type === 'movie' ? await tmdb.getMovieDetails(tmdbId!) : await tmdb.getTVDetails(tmdbId!);
      const row = tmdbToTitleRow(type!, details);

      const { data: saved } = await supabase.rpc('upsert_title', { p_title: row as any });
      if (saved?.id) return saved as TitleRow;
      // Falhou a gravação: usa o cache antigo se houver, senão só o TMDB
      if (cached) return { ...cached, ...row };
      return { ...row, id: null, updated_at: null };
    },
  });
}

export function useTitleSearch(query: string) {
  return useSupabaseQuery<any[]>(
    ['titles', 'search', query],
    async () => {
      const { data, error } = await supabase
        .from('titles')
        .select('*')
        .or(`title.ilike.%${query}%,name.ilike.%${query}%`)
        .order('popularity', { ascending: false })
        .limit(20);
      return { data, error };
    },
    { enabled: query.length >= 2, staleTime: 1000 * 60 * 5 }
  );
}

export function usePopularTitles(type: 'movie' | 'tv' = 'movie', page = 1) {
  return useSupabaseQuery<any[]>(
    ['titles', 'popular', type, page.toString()],
    async () => {
      const { data, error } = await supabase
        .from('titles')
        .select('*')
        .eq('type', type)
        .order('popularity', { ascending: false })
        .range((page - 1) * 20, page * 20 - 1);
      return { data, error };
    }
  );
}

// ============================================================================
// TMDB Direct Hooks (React Query)
// ============================================================================

export function useTMDBMovieDetails(movieId: number | null) {
  return useQuery<TMDBMovieDetails>({
    queryKey: ['tmdb', 'movie', movieId],
    queryFn: () => tmdb.getMovieDetails(movieId!),
    enabled: !!movieId,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

export function useTMDBTVDetails(tvId: number | null) {
  return useQuery<TMDBTVDetails>({
    queryKey: ['tmdb', 'tv', tvId],
    queryFn: () => tmdb.getTVDetails(tvId!),
    enabled: !!tvId,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

export function useTMDBSeasonDetails(tvId: number | null, seasonNumber: number | null) {
  return useQuery<TMDBSeasonDetails>({
    queryKey: ['tmdb', 'season', tvId, seasonNumber],
    queryFn: () => tmdb.getSeasonDetails(tvId!, seasonNumber!),
    enabled: !!tvId && !!seasonNumber,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

export function useTMDBEpisodeDetails(tvId: number | null, seasonNumber: number | null, episodeNumber: number | null) {
  return useQuery<TMDBEpisodeDetails>({
    queryKey: ['tmdb', 'episode', tvId, seasonNumber, episodeNumber],
    queryFn: () => tmdb.getEpisodeDetails(tvId!, seasonNumber!, episodeNumber!),
    enabled: !!tvId && !!seasonNumber && !!episodeNumber,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

// ============================================================================
// User Titles Hooks
// ============================================================================

export type UserTitleWithTitle = UserTitleRow & { titles: TitleRow | null };

export type UserProfile = Tables<'profiles'>;
export type ProfileSummary = Pick<UserProfile, 'id' | 'username' | 'display_name' | 'avatar_url'>;
type TitleSummary = Pick<TitleRow, 'id' | 'tmdb_id' | 'title' | 'poster_path' | 'type'>;

export type UserReview = Tables<'reviews'> & { titles: TitleSummary | null };
export type UserTheory = Tables<'theories'> & { titles: TitleSummary | null };

export type FollowerUser = ProfileSummary;
export type FollowData = Tables<'follows'> & {
  follower?: FollowerUser | null;
  following?: FollowerUser | null;
};

export function useUserTitles(userId: string | null, status?: 'watched' | 'watching' | 'interested') {
  return useSupabaseQuery<UserTitleWithTitle[]>(
    ['user-titles', userId, status],
    async () => {
      let query = supabase
        .from('user_titles')
        .select(`
          *,
          titles (*)
        `)
        .eq('user_id', userId!)
        .order('updated_at', { ascending: false });

      if (status) query = query.eq('status', status);

      const { data, error } = await query;
      return { data, error };
    },
    { enabled: !!userId }
  );
}

export function useProfile(userId: string | null) {
  return useSupabaseQuery<UserProfile>(
    ['profile', userId],
    async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId!).single();
      return { data, error };
    },
    { enabled: !!userId }
  );
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<UserProfile, TablesUpdate<'profiles'> & { id: string }>(
    async (input) => {
      const { id, ...updates } = input;
      const { data, error } = await supabase.from('profiles').update(updates).eq('id', id).select().single();
      return { data, error };
    },
    {
      onSuccess: (data) => {
        queryClient.setQueryData(['profile', data.id], data);
        queryClient.invalidateQueries({ queryKey: ['profile'] });
      },
    }
  );
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<UserProfile, { userId: string; file: Blob; fileName: string }>(
    async (input) => {
      const { userId, file, fileName } = input;
      const filePath = `avatars/${userId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const { data, error } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', userId)
        .select()
        .single();

      return { data, error };
    },
    {
      onSuccess: (data) => {
        queryClient.setQueryData(['profile', data.id], data);
        queryClient.invalidateQueries({ queryKey: ['profile'] });
      },
    }
  );
}

export function useFollowers(userId: string | null) {
  return useSupabaseQuery<FollowData[]>(
    ['followers', userId],
    async () => {
      const { data, error } = await supabase
        .from('follows')
        .select(`
          *,
          follower:profiles!follower_id (id, username, display_name, avatar_url)
        `)
        .eq('following_id', userId!)
        .order('created_at', { ascending: false });
      return { data, error };
    },
    { enabled: !!userId }
  );
}

export function useFollowing(userId: string | null) {
  return useSupabaseQuery<FollowData[]>(
    ['following', userId],
    async () => {
      const { data, error } = await supabase
        .from('follows')
        .select(`
          *,
          following:profiles!following_id (id, username, display_name, avatar_url)
        `)
        .eq('follower_id', userId!)
        .order('created_at', { ascending: false });
      return { data, error };
    },
    { enabled: !!userId }
  );
}

export function useUserTitle(userId: string | null, titleId: number | null) {
  return useSupabaseQuery<UserTitleRow>(
    ['user-title', userId, titleId],
    async () => {
      if (!userId || !titleId) return { data: null, error: null };
      const { data, error } = await supabase
        .from('user_titles')
        .select('*')
        .eq('user_id', userId)
        .eq('title_id', titleId)
        .maybeSingle();
      return { data, error };
    },
    { enabled: !!userId && !!titleId }
  );
}

export function useAddToList() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (input: { user_id: string; title_id: number; status: UserTitleRow['status']; progress?: any }) => {
      return supabase.from('user_titles').upsert(input, { onConflict: 'user_id,title_id' }).select().single();
    },
    {
      onSuccess: (row: any) => {
        if (row) queryClient.setQueryData(['user-title', row.user_id, row.title_id], row);
        queryClient.invalidateQueries({ queryKey: ['user-titles'] });
      },
    }
  );
}

export function useUpdateProgress() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (input: { id: string; progress: any; status?: UserTitleRow['status'] }) => {
      return supabase.from('user_titles').update(input).eq('id', input.id);
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['user-titles'] });
      },
    }
  );
}

/**
 * Marca/desmarca episódios. Cria a linha em user_titles se o título ainda não
 * estiver na lista (status "watching"), e vira "watched" quando o total visto
 * alcança `totalEpisodes`. Atualiza a tela na hora e desfaz se o banco recusar.
 */
export function useSetEpisodesWatched() {
  const queryClient = useQueryClient();
  type Vars = {
    userId: string;
    titleId: number;
    season: number;
    episodes: number[];
    watched: boolean;
    totalEpisodes?: number | null;
  };
  type Ctx = { key: readonly unknown[]; previous: UserTitleRow | null | undefined };
  return useSupabaseMutation<UserTitleRow, Vars, Ctx>(
    async ({ userId, titleId, season, episodes, watched, totalEpisodes }) => {
      const key = ['user-title', userId, titleId] as const;
      // Usa o valor otimista do cache (já com a marcação) como base
      const current = queryClient.getQueryData<UserTitleRow | null>(key);
      const progress = current ? parseProgress(current.progress) : setEpisodes(parseProgress(null), season, episodes, watched);
      const total = countWatched(progress);
      const done = !!totalEpisodes && total >= totalEpisodes;
      const status: UserTitleRow['status'] = done ? 'watched' : 'watching';
      return supabase
        .from('user_titles')
        .upsert(
          {
            user_id: userId,
            title_id: titleId,
            status,
            progress: progress as unknown as Json,
            started_at: current?.started_at ?? new Date().toISOString(),
            finished_at: done ? current?.finished_at ?? new Date().toISOString() : null,
          },
          { onConflict: 'user_id,title_id' }
        )
        .select()
        .single();
    },
    {
      onMutate: async ({ userId, titleId, season, episodes, watched }) => {
        const key = ['user-title', userId, titleId] as const;
        await queryClient.cancelQueries({ queryKey: key });
        const previous = queryClient.getQueryData<UserTitleRow | null>(key);
        if (previous) {
          const next = setEpisodes(parseProgress(previous.progress), season, episodes, watched);
          queryClient.setQueryData(key, { ...previous, progress: next as unknown as Json });
        }
        return { key, previous };
      },
      onError: (_e, _v, ctx) => {
        if (ctx) queryClient.setQueryData(ctx.key, ctx.previous);
      },
      onSuccess: (row, _v, ctx) => {
        if (ctx && row) queryClient.setQueryData(ctx.key, row);
        queryClient.invalidateQueries({ queryKey: ['user-titles'] });
      },
    }
  );
}

export function useRateTitle() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (input: { id: string; rating_overall: number; rating_criteria: any[] }) => {
      return supabase.from('user_titles').update({
        rating_overall: input.rating_overall,
        rating_criteria: input.rating_criteria,
      }).eq('id', input.id);
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['user-titles'] });
      },
    }
  );
}

export function useDeleteUserTitle() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (id: string) => supabase.from('user_titles').delete().eq('id', id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['user-titles'] });
      },
    }
  );
}

// ============================================================================
// Review Hooks
// ============================================================================

export type ReviewWithUser = Tables<'reviews'> & {
  user: ProfileSummary | null;
  /** true se o usuário logado curtiu */
  user_like: boolean;
};

export function useReviews(
  titleId: number | null,
  options?: { season?: number; episode?: number; currentUserId?: string | null }
) {
  const currentUserId = options?.currentUserId ?? null;
  return useSupabaseQuery<ReviewWithUser[]>(
    ['reviews', titleId, options?.season, options?.episode, currentUserId],
    async () => {
      // Embed de likes filtrado pelo usuário atual: vem [] ou [{id}].
      // UUID nulo garante lista vazia quando ninguém está logado.
      let query = supabase
        .from('reviews')
        .select(`
          *,
          user:profiles!user_id (id, username, display_name, avatar_url),
          my_likes:likes!review_id (id)
        `)
        .eq('title_id', titleId!)
        .eq('visibility', 'public')
        .eq('my_likes.user_id', currentUserId ?? '00000000-0000-0000-0000-000000000000')
        .order('created_at', { ascending: false });

      if (options?.season) query = query.eq('season_number', options.season);
      if (options?.episode) query = query.eq('episode_number', options.episode);

      const { data, error } = await query;
      const rows = (data as any[] | null)?.map(({ my_likes, ...r }) => ({
        ...r,
        user_like: Array.isArray(my_likes) && my_likes.length > 0,
      }));
      return { data: rows ?? null, error };
    },
    { enabled: !!titleId }
  );
}

export function useUserReviews(userId: string | null) {
  return useSupabaseQuery<UserReview[]>(
    ['reviews', 'user', userId],
    () => supabase
      .from('reviews')
      .select(`
        *,
        titles (id, tmdb_id, title, poster_path, type)
      `)
      .eq('user_id', userId!)
      .order('created_at', { ascending: false }),
    { enabled: !!userId }
  );
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (review: TablesInsert<'reviews'>) => supabase.from('reviews').insert(review).select().single(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['reviews'] });
        queryClient.invalidateQueries({ queryKey: ['feed'] });
      },
    }
  );
}

export function useDeleteReview() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    // RLS só deixa apagar a própria review
    async (reviewId: string) => supabase.from('reviews').delete().eq('id', reviewId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['reviews'] });
        queryClient.invalidateQueries({ queryKey: ['feed'] });
      },
    }
  );
}

type ReviewsSnapshot = [readonly unknown[], unknown][];

export function useLikeReview() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<unknown, { reviewId: string; userId: string }, { snapshot: ReviewsSnapshot }>(
    async ({ reviewId, userId }) => {
      const { data: existing } = await supabase
        .from('likes')
        .select('id')
        .eq('review_id', reviewId)
        .eq('user_id', userId)
        .maybeSingle();

      if (existing) {
        return supabase.from('likes').delete().eq('id', existing.id);
      }
      return supabase.from('likes').insert({ review_id: reviewId, user_id: userId });
    },
    {
      onMutate: async ({ reviewId }) => {
        await queryClient.cancelQueries({ queryKey: ['reviews'] });
        const snapshot = queryClient.getQueriesData({ queryKey: ['reviews'] }) as ReviewsSnapshot;
        queryClient.setQueriesData({ queryKey: ['reviews'] }, (old: unknown) => {
          if (!Array.isArray(old)) return old;
          return old.map((review: any) => {
            if (review.id !== reviewId) return review;
            const liked = !!review.user_like;
            const count = review.likes_count ?? 0;
            return { ...review, user_like: !liked, likes_count: liked ? Math.max(0, count - 1) : count + 1 };
          });
        });
        return { snapshot };
      },
      onError: (_err, _vars, context) => {
        context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
      },
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: ['reviews'] });
        queryClient.invalidateQueries({ queryKey: ['feed'] });
      },
    }
  );
}

// ============================================================================
// Theory Hooks
// ============================================================================

export type TheoryWithUser = Tables<'theories'> & { user: ProfileSummary | null };

export function useTheories(titleId: number | null) {
  return useSupabaseQuery<TheoryWithUser[]>(
    ['theories', titleId],
    async () => {
      const { data, error } = await supabase
        .from('theories')
        .select(`
          *,
          user:profiles!user_id (id, username, display_name, avatar_url)
        `)
        .eq('title_id', titleId!)
        .eq('is_private', false)
        .order('created_at', { ascending: false });
      return { data, error };
    },
    { enabled: !!titleId }
  );
}

export function useUserTheories(userId: string | null) {
  return useSupabaseQuery<UserTheory[]>(
    ['theories', 'user', userId],
    () => supabase
      .from('theories')
      .select(`
        *,
        titles (id, tmdb_id, title, poster_path, type)
      `)
      .eq('user_id', userId!)
      .order('created_at', { ascending: false }),
    { enabled: !!userId }
  );
}

export function useCreateTheory() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (theory: TablesInsert<'theories'>) => supabase.from('theories').insert(theory).select().single(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['theories'] });
        queryClient.invalidateQueries({ queryKey: ['feed'] });
      },
    }
  );
}

export function useUpdateTheoryCanvas() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async ({ id, canvas_json }: { id: string; canvas_json: any }) => {
      return supabase.from('theories').update({ canvas_json }).eq('id', id);
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['theories'] });
      },
    }
  );
}

// ============================================================================
// Social Hooks
// ============================================================================

export function useFollow(userId: string | null, targetId: string | null) {
  return useSupabaseQuery(
    ['follow', userId, targetId],
    () => supabase
      .from('follows')
      .select('*')
      .eq('follower_id', userId!)
      .eq('following_id', targetId!)
      .maybeSingle(),
    { enabled: !!userId && !!targetId }
  );
}

export function useToggleFollow() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async ({ followerId, followingId }: { followerId: string; followingId: string }) => {
      // follows não tem coluna id: a chave é (follower_id, following_id)
      const { data: existing } = await supabase
        .from('follows')
        .select('follower_id')
        .eq('follower_id', followerId)
        .eq('following_id', followingId)
        .maybeSingle();

      if (existing) {
        return supabase
          .from('follows')
          .delete()
          .eq('follower_id', followerId)
          .eq('following_id', followingId);
      } else {
        return supabase.from('follows').insert({ follower_id: followerId, following_id: followingId });
      }
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['followers'] });
        queryClient.invalidateQueries({ queryKey: ['following'] });
        queryClient.invalidateQueries({ queryKey: ['follow'] });
      },
    }
  );
}

// ============================================================================
// Notification Hooks
// ============================================================================

export function useNotifications(userId: string | null) {
  return useSupabaseQuery(
    ['notifications', userId],
    () => supabase
      .from('notifications')
      .select(`
        *,
        actor:profiles!actor_id (id, username, display_name, avatar_url)
      `)
      .eq('user_id', userId!)
      .order('created_at', { ascending: false })
      .limit(50),
    { enabled: !!userId }
  );
}

export function useUnreadNotificationsCount(userId: string | null) {
  return useSupabaseQuery(
    ['notifications', 'unread', userId],
    () => supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId!)
      .is('read_at', null),
    { enabled: !!userId, refetchInterval: 30000 }
  );
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (notificationIds: string[]) => {
      return supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .in('id', notificationIds);
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      },
    }
  );
}

// ============================================================================
// Rating Criteria Hooks
// ============================================================================

export function useRatingCriteria(userId: string | null) {
  return useSupabaseQuery(
    ['rating-criteria', userId],
    () => supabase
      .from('rating_criteria')
      .select('*')
      .or(`user_id.is.null,user_id.eq.${userId}`)
      .order('sort_order', { ascending: true }),
    { enabled: true }
  );
}

export type FeedItem = {
  id: string;
  type: 'review' | 'theory';
  created_at: string | null;
  user_id: string;
  title_id: number;
  content: string | null;
  markdown_content: string | null;
  canvas_json: unknown;
  theory_type: 'canvas' | 'markdown' | null;
  name: string | null;
  rating_overall: number | null;
  rating_criteria: any;
  spoilers: boolean | null;
  likes_count: number;
  comments_count: number;
  user_like: boolean;
  user: ProfileSummary | null;
  titles: TitleSummary | null;
};

export function useFeed(userId: string | null) {
  return useSupabaseQuery<FeedItem[]>(
    ['feed', userId],
    () => supabase.rpc('get_feed', { p_user_id: userId!, p_limit: 50 }),
    { enabled: !!userId, refetchInterval: 30000 }
  );
}

export function useCreateRatingCriterion() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (criterion: any) => supabase.from('rating_criteria').insert(criterion).select().single(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['rating-criteria'] });
      },
    }
  );
}

// ============================================================================
// Utility Hooks
// ============================================================================

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) setMatches(media.matches);
    const listener = () => setMatches(media.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [matches, query]);

  return matches;
}

export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback((value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  }, [key, storedValue]);

  return [storedValue, setValue];
}

export function useOnScreen(ref: React.RefObject<Element>, rootMargin = '0px'): boolean {
  const [isIntersecting, setIsIntersecting] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setIsIntersecting(entry.isIntersecting),
      { rootMargin }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return isIntersecting;
}

// ============================================================================
// TMDB Hooks
// ============================================================================

export function useTMDBMultiSearch(query: string) {
  return useQuery({
    queryKey: ['tmdb', 'search', 'multi', query],
    queryFn: () => tmdb.searchMulti(query),
    enabled: query.length >= 2,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
}

export function useTMDBMovieSearch(query: string) {
  return useQuery({
    queryKey: ['tmdb', 'search', 'movie', query],
    queryFn: () => tmdb.searchMovies(query),
    enabled: query.length >= 2,
    staleTime: 1000 * 60 * 5,
  });
}

export function useTMDBTVSearch(query: string) {
  return useQuery({
    queryKey: ['tmdb', 'search', 'tv', query],
    queryFn: () => tmdb.searchTV(query),
    enabled: query.length >= 2,
    staleTime: 1000 * 60 * 5,
  });
}

export function useTMDBTrending(mediaType: 'movie' | 'tv' | 'all' = 'all', timeWindow: 'day' | 'week' = 'week') {
  return useQuery({
    queryKey: ['tmdb', 'trending', mediaType, timeWindow],
    queryFn: () => tmdb.getTrending(mediaType, timeWindow),
    staleTime: 1000 * 60 * 15,
  });
}

export function useTMDBPopularMovies(page = 1) {
  return useQuery({
    queryKey: ['tmdb', 'popular', 'movie', page],
    queryFn: () => tmdb.getPopularMovies(page),
    staleTime: 1000 * 60 * 15,
  });
}

export function useTMDBPopularTV(page = 1) {
  return useQuery({
    queryKey: ['tmdb', 'popular', 'tv', page],
    queryFn: () => tmdb.getPopularTV(page),
    staleTime: 1000 * 60 * 15,
  });
}

export function useTMDBTopRatedMovies(page = 1) {
  return useQuery({
    queryKey: ['tmdb', 'top-rated', 'movie', page],
    queryFn: () => tmdb.getTopRatedMovies(page),
    staleTime: 1000 * 60 * 60,
  });
}

export function useTMDBTopRatedTV(page = 1) {
  return useQuery({
    queryKey: ['tmdb', 'top-rated', 'tv', page],
    queryFn: () => tmdb.getTopRatedTV(page),
    staleTime: 1000 * 60 * 60,
  });
}

export function useTMDBUpcomingMovies(page = 1) {
  return useQuery({
    queryKey: ['tmdb', 'upcoming', 'movie', page],
    queryFn: () => tmdb.getUpcomingMovies(page),
    staleTime: 1000 * 60 * 60,
  });
}

export function useTMDBAiringTodayTV(page = 1) {
  return useQuery({
    queryKey: ['tmdb', 'airing-today', 'tv', page],
    queryFn: () => tmdb.getAiringTodayTV(page),
    staleTime: 1000 * 60 * 30,
  });
}

export function useTMDBMovieGenres() {
  return useQuery({
    queryKey: ['tmdb', 'genres', 'movie'],
    queryFn: () => tmdb.getMovieGenres(),
    staleTime: 1000 * 60 * 60 * 24,
  });
}

export function useTMDBTVGenres() {
  return useQuery({
    queryKey: ['tmdb', 'genres', 'tv'],
    queryFn: () => tmdb.getTVGenres(),
    staleTime: 1000 * 60 * 60 * 24,
  });
}

// Re-export TMDB types and helpers
export { tmdb } from '@cinefolify/api/tmdb-client';
// TMDBSeason, TMDBEpisode, TMDBGenre e TMDBImage já saem de ../types
export type { TMDBMedia, TMDBMovieDetails, TMDBTVDetails, TMDBSeasonDetails, TMDBEpisodeDetails } from '@cinefolify/api/tmdb-client';