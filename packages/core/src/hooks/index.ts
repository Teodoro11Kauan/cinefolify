import { useState, useEffect, useCallback } from 'react';
import { useQuery, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@cinefolify/api/supabase-client';
import { tmdb } from '@cinefolify/api/tmdb-client';
import type { Json, Tables, TablesInsert, TablesUpdate } from '@cinefolify/core/db.types';
import { countWatched, parseProgress, setEpisodes } from '@cinefolify/core/utils';
import type { TMDBMovieDetails, TMDBTVDetails, TMDBSeasonDetails, TMDBEpisodeDetails } from '@cinefolify/api/tmdb-client';
import { NIL_UUID, useSupabaseMutation, useSupabaseQuery, withUserLike } from './base';
import { tmdbToTitleRow } from './titles';
import { useToggleLike } from './social';

export { useSupabaseQuery, useSupabaseMutation, NIL_UUID, withUserLike } from './base';
export { tmdbToTitleRow } from './titles';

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
// Title Hooks
// ============================================================================

export type TitleRow = Tables<'titles'>;
export type UserTitleRow = Tables<'user_titles'>;

/** Nome exibível: a tabela `titles` guarda filmes e séries na coluna `title`. */
export function getTitleName(t: { title?: string | null; name?: string | null } | null | undefined): string {
  return t?.title || t?.name || '';
}

const TITLE_CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7; // 7 dias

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

/** Busca no cache local de títulos (o que já passou pelo app). A busca principal é no TMDB. */
export function useTitleSearch(query: string) {
  const q = query.trim();
  return useSupabaseQuery<TitleRow[]>(
    ['titles', 'search', q],
    async () => {
      // % e _ são curingas do ILIKE: escapa o que a pessoa digitou
      const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      const { data, error } = await supabase
        .from('titles')
        .select('*')
        .ilike('title', pattern)
        .order('popularity', { ascending: false, nullsFirst: false })
        .limit(20);
      return { data, error };
    },
    { enabled: q.length >= 2, staleTime: 1000 * 60 * 5 }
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
    // Temporada 0 (especiais) é válida: não usar !!seasonNumber
    enabled: !!tvId && seasonNumber != null,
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

export type UserReview = Tables<'reviews'> & { titles: TitleSummary | null; user_like?: boolean };
/** Sem canvas_json na listagem do perfil (opcional aqui para compatibilidade). */
export type UserTheory = Omit<Tables<'theories'>, 'canvas_json'> & {
  canvas_json?: Json | null;
  titles: TitleSummary | null;
  user_like?: boolean;
};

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

/**
 * Sobe a foto de perfil para o bucket `avatars` em `<userId>/avatar-<ts>.<ext>`
 * (a policy exige a pasta com o id) e grava a URL pública no profile.
 * `file`: Blob (web) ou ArrayBuffer (no RN, decodificado do base64 do image picker).
 */
export function useUploadAvatar() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<UserProfile, { userId: string; file: Blob | ArrayBuffer; contentType?: string }>(
    async ({ userId, file, contentType = 'image/jpeg' }) => {
      const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
      // Nome novo a cada upload: evita a foto antiga presa no cache das imagens
      const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true, contentType, cacheControl: '31536000' });
      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath);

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
        queryClient.invalidateQueries({ queryKey: ['feed'] });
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
      // Usa o valor otimista do cache (já com a marcação) como base.
      // Cache vazio (undefined) não quer dizer "sem progresso": busca a linha
      // no banco, senão o upsert apagaria o progresso salvo.
      let current = queryClient.getQueryData<UserTitleRow | null>(key);
      let optimisticApplied = current !== undefined && current !== null;
      if (current === undefined) {
        const { data, error } = await supabase
          .from('user_titles')
          .select('*')
          .eq('user_id', userId)
          .eq('title_id', titleId)
          .maybeSingle();
        if (error) throw error;
        current = data;
        optimisticApplied = false;
      }
      const progress = optimisticApplied
        ? parseProgress(current!.progress)
        : setEpisodes(parseProgress(current?.progress ?? null), season, episodes, watched);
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
        // A tela do título lê a entrada individual: sem isso ela continua "na lista"
        queryClient.invalidateQueries({ queryKey: ['user-title'] });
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
      // Sem filtro de visibilidade: o RLS já devolve públicas + "seguidores"
      // de quem eu sigo + as minhas (inclusive privadas).
      // Embed de likes filtrado pelo usuário atual: vem [] ou [{id}].
      let query = supabase
        .from('reviews')
        .select(`
          *,
          user:profiles!user_id (id, username, display_name, avatar_url),
          my_likes:likes!review_id (id)
        `)
        .eq('title_id', titleId!)
        .eq('my_likes.user_id', currentUserId ?? NIL_UUID)
        .order('created_at', { ascending: false });

      if (options?.season) query = query.eq('season_number', options.season);
      if (options?.episode) query = query.eq('episode_number', options.episode);

      const { data, error } = await query;
      return { data: data ? withUserLike(data as any[]) : null, error };
    },
    { enabled: !!titleId }
  );
}

/** Reviews de uma pessoa (perfil). `currentUserId` marca as que eu curti. */
export function useUserReviews(userId: string | null, currentUserId?: string | null) {
  return useSupabaseQuery<UserReview[]>(
    ['reviews', 'user', userId, currentUserId ?? null],
    async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          titles (id, tmdb_id, title, poster_path, type),
          my_likes:likes!review_id (id)
        `)
        .eq('user_id', userId!)
        .eq('my_likes.user_id', currentUserId ?? NIL_UUID)
        .order('created_at', { ascending: false });
      return { data: data ? withUserLike(data as any[]) : null, error };
    },
    { enabled: !!userId }
  );
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<Tables<'reviews'>, TablesInsert<'reviews'>>(
    async (review) => supabase.from('reviews').insert(review).select().single(),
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

/** Curtir/descurtir review. Atalho para useToggleLike com target 'review'. */
export function useLikeReview() {
  const toggle = useToggleLike();
  return {
    ...toggle,
    mutate: ({ reviewId, userId }: { reviewId: string; userId: string }) =>
      toggle.mutate({ target: 'review', id: reviewId, userId }),
  };
}

// ============================================================================
// Theory Hooks
// ============================================================================

export type TheoryWithUser = Omit<Tables<'theories'>, 'canvas_json'> & {
  canvas_json?: Json | null;
  user: ProfileSummary | null;
  /** true se o usuário logado curtiu */
  user_like: boolean;
};

/**
 * Teorias de um título. O RLS decide o que aparece (públicas, "seguidores"
 * de quem eu sigo e as minhas). O canvas fica de fora: é pesado e a lista
 * não desenha; a tela da teoria busca com useTheory.
 */
export function useTheories(titleId: number | null, currentUserId?: string | null) {
  return useSupabaseQuery<TheoryWithUser[]>(
    ['theories', titleId, currentUserId ?? null],
    async () => {
      const { data, error } = await supabase
        .from('theories')
        .select(`
          id, user_id, title_id, name, type, markdown_content, season_number, episode_number, visibility, likes_count, comments_count,
          created_at, updated_at, edited_at,
          user:profiles!user_id (id, username, display_name, avatar_url),
          my_likes:likes!theory_id (id)
        `)
        .eq('title_id', titleId!)
        .eq('my_likes.user_id', currentUserId ?? NIL_UUID)
        .order('created_at', { ascending: false });
      return { data: data ? withUserLike(data as any[]) : null, error };
    },
    { enabled: !!titleId }
  );
}

/** Teorias de uma pessoa (perfil), sem o canvas (pesado; a tela da teoria busca). */
export function useUserTheories(userId: string | null, currentUserId?: string | null) {
  return useSupabaseQuery<UserTheory[]>(
    ['theories', 'user', userId, currentUserId ?? null],
    async () => {
      const { data, error } = await supabase
        .from('theories')
        .select(`
          id, user_id, title_id, name, type, markdown_content, season_number, episode_number, visibility, likes_count, comments_count,
          created_at, updated_at, edited_at,
          titles (id, tmdb_id, title, poster_path, type),
          my_likes:likes!theory_id (id)
        `)
        .eq('user_id', userId!)
        .eq('my_likes.user_id', currentUserId ?? NIL_UUID)
        .order('created_at', { ascending: false });
      return { data: data ? withUserLike(data as any[]) : null, error };
    },
    { enabled: !!userId }
  );
}

export function useCreateTheory() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<Tables<'theories'>, TablesInsert<'theories'>>(
    async (theory) => supabase.from('theories').insert(theory).select().single(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['theories'] });
        queryClient.invalidateQueries({ queryKey: ['feed'] });
      },
    }
  );
}

/** Grava o canvas sem invalidar listas (o auto-save roda a cada 2 s de pausa). */
export function useUpdateTheoryCanvas() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<{ id: string; updated_at: string | null }, { id: string; canvas_json: Json }>(
    async ({ id, canvas_json }) =>
      supabase.from('theories').update({ canvas_json }).eq('id', id).select('id, updated_at').single(),
    {
      onSuccess: (row, { canvas_json }) => {
        queryClient.setQueriesData({ queryKey: ['theory', row.id] }, (old: any) =>
          old ? { ...old, canvas_json, updated_at: row.updated_at } : old
        );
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
        queryClient.invalidateQueries({ queryKey: ['follow-counts'] });
        queryClient.invalidateQueries({ queryKey: ['feed'] });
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

export type RatingCriterionRow = Tables<'rating_criteria'>;

/** Critérios globais (user_id null) + os da pessoa. O RLS já limita aos dois grupos. */
export function useRatingCriteria(userId: string | null) {
  return useSupabaseQuery<RatingCriterionRow[]>(
    ['rating-criteria', userId],
    () => {
      let q = supabase.from('rating_criteria').select('*');
      q = userId ? q.or(`user_id.is.null,user_id.eq.${userId}`) : q.is('user_id', null);
      return q.order('sort_order', { ascending: true, nullsFirst: false }).order('name');
    },
    { staleTime: 1000 * 60 * 30 }
  );
}

export type FeedItem = {
  id: string;
  type: 'review' | 'theory';
  created_at: string;
  user_id: string;
  title_id: number;
  content: string | null;
  markdown_content: string | null;
  theory_type: 'canvas' | 'markdown' | null;
  name: string | null;
  rating_overall: number | null;
  rating_criteria: any;
  spoilers: boolean | null;
  visibility: 'public' | 'followers' | 'private' | null;
  season_number: number | null;
  episode_number: number | null;
  likes_count: number;
  comments_count: number;
  user_like: boolean;
  user: ProfileSummary | null;
  titles: (TitleSummary & { backdrop_path?: string | null }) | null;
};

export type FeedScope = 'following' | 'everyone';

const FEED_PAGE = 20;

/**
 * Feed paginado por cursor (created_at do último item). `following` = quem
 * eu sigo + eu; `everyone` = tudo que é público.
 * Antes da migration 20261215120000 o RPC só aceita (p_user_id, p_limit):
 * nesse caso cai para a versão antiga, sem paginação.
 */
export function useFeed(userId: string | null, scope: FeedScope = 'following') {
  return useInfiniteQuery<FeedItem[], Error, { pages: FeedItem[][]; pageParams: (string | null)[] }, readonly unknown[], string | null>({
    queryKey: ['feed', userId, scope],
    enabled: !!userId,
    initialPageParam: null,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc('get_feed', {
        p_user_id: userId!,
        p_limit: FEED_PAGE,
        p_before: pageParam ?? undefined, // omitido = primeira página
        p_scope: scope,
      });
      if (error) {
        // PGRST202: função com essa assinatura não existe (migration não aplicada)
        if ((error as { code?: string }).code === 'PGRST202') {
          // A versão antiga não pagina: a primeira página traz tudo e a lista acaba aí
          if (pageParam) return [];
          const legacy = await supabase.rpc('get_feed', { p_user_id: userId!, p_limit: 50 });
          if (legacy.error) throw legacy.error;
          return (legacy.data as unknown as FeedItem[]) ?? [];
        }
        throw error;
      }
      return (data as unknown as FeedItem[]) ?? [];
    },
    getNextPageParam: (last) => (last.length >= FEED_PAGE ? last[last.length - 1]?.created_at ?? null : null),
    staleTime: 1000 * 30,
  });
}

export function useCreateRatingCriterion() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<RatingCriterionRow, TablesInsert<'rating_criteria'>>(
    async (criterion) => supabase.from('rating_criteria').insert(criterion).select().single(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['rating-criteria'] });
      },
    }
  );
}

export function useUpdateRatingCriterion() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<RatingCriterionRow, { id: string } & TablesUpdate<'rating_criteria'>>(
    async ({ id, ...patch }) => supabase.from('rating_criteria').update(patch).eq('id', id).select().single(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['rating-criteria'] });
      },
    }
  );
}

export function useDeleteRatingCriterion() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<null, string>(
    // RLS: só apaga critério próprio (os globais não têm dono)
    async (id) => supabase.from('rating_criteria').delete().eq('id', id),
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

// Hooks por área (arquivos separados; tipos compartilhados continuam aqui)
export * from './social';
export * from './content';
export * from './spoiler';
export * from './account';
export * from './lists';
export * from './storage';

// Re-export TMDB types and helpers
export { tmdb } from '@cinefolify/api/tmdb-client';
// TMDBSeason, TMDBEpisode, TMDBGenre e TMDBImage já saem de ../types
export type { TMDBMedia, TMDBMovieDetails, TMDBTVDetails, TMDBSeasonDetails, TMDBEpisodeDetails } from '@cinefolify/api/tmdb-client';