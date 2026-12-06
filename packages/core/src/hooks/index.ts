import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { supabase } from '@cinefolify/api/supabase-client';
import type { Database } from '@cinefolify/core/db.types';

// ============================================================================
// Auth Hooks
// ============================================================================

export function useUser() {
  const { user, loading } = useAuth();
  return { user, loading };
}

export function useSession() {
  const { session, loading } = useAuth();
  return { session, loading };
}

function useAuth() {
  const [user, setUser] = useState<Database['public']['Tables']['profiles']['Row'] | null>(null);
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

export function useSupabaseQuery<T>(
  key: string[],
  queryFn: () => Promise<{ data: T | null; error: any }>,
  options?: UseQueryOptions<T>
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

export function useSupabaseMutation<T, TVariables>(
  mutationFn: (vars: TVariables) => Promise<{ data: T | null; error: any }>,
  options?: UseMutationOptions<T, Error, TVariables>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: TVariables) => {
      const { data, error } = await mutationFn(vars);
      if (error) throw error;
      return data as T;
    },
    onSuccess: (data, variables, context) => {
      options?.onSuccess?.(data, variables, context);
    },
    onError: (error, variables, context) => {
      options?.onError?.(error, variables, context);
    },
    ...options,
  });
}

// ============================================================================
// Title Hooks
// ============================================================================

export function useTitle(titleId: number | null) {
  return useSupabaseQuery(
    ['title', titleId],
    () => supabase.from('titles').select('*').eq('id', titleId).single(),
    { enabled: !!titleId }
  );
}

export function useTitleSearch(query: string) {
  return useSupabaseQuery(
    ['titles', 'search', query],
    () => supabase.rpc('search_titles', { search_query: query }),
    { enabled: query.length >= 2, staleTime: 1000 * 60 * 5 }
  );
}

export function usePopularTitles(type: 'movie' | 'tv' = 'movie', page = 1) {
  return useSupabaseQuery(
    ['titles', 'popular', type, page],
    () => supabase
      .from('titles')
      .select('*')
      .eq('type', type)
      .order('popularity', { ascending: false })
      .range((page - 1) * 20, page * 20 - 1)
  );
}

// ============================================================================
// User Titles Hooks
// ============================================================================

export function useUserTitles(userId: string | null, status?: 'watched' | 'watching' | 'interested') {
  return useSupabaseQuery(
    ['user-titles', userId, status],
    () => {
      let query = supabase
        .from('user_titles')
        .select(`
          *,
          titles (*)
        `)
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });

      if (status) query = query.eq('status', status);

      return query;
    },
    { enabled: !!userId }
  );
}

export function useUserTitle(userId: string | null, titleId: number | null) {
  return useSupabaseQuery(
    ['user-title', userId, titleId],
    () => supabase
      .from('user_titles')
      .select('*')
      .eq('user_id', userId)
      .eq('title_id', titleId)
      .single(),
    { enabled: !!userId && !!titleId }
  );
}

export function useAddToList() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (input: { user_id: string; title_id: number; status: string; progress?: any }) => {
      return supabase.from('user_titles').upsert(input, { onConflict: 'user_id,title_id' });
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['user-titles'] });
      },
    }
  );
}

export function useUpdateProgress() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (input: { id: string; progress: any; status?: string }) => {
      return supabase.from('user_titles').update(input).eq('id', input.id);
    },
    {
      onSuccess: () => {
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

// ============================================================================
// Review Hooks
// ============================================================================

export function useReviews(titleId: number, options?: { season?: number; episode?: number }) {
  return useSupabaseQuery(
    ['reviews', titleId, options?.season, options?.episode],
    () => {
      let query = supabase
        .from('reviews')
        .select(`
          *,
          user:profiles!user_id (id, username, display_name, avatar_url),
          user_like:likes!review_id (id)
        `)
        .eq('title_id', titleId)
        .eq('visibility', 'public')
        .order('created_at', { ascending: false });

      if (options?.season) query = query.eq('season_number', options.season);
      if (options?.episode) query = query.eq('episode_number', options.episode);

      return query;
    }
  );
}

export function useUserReviews(userId: string) {
  return useSupabaseQuery(
    ['reviews', 'user', userId],
    () => supabase
      .from('reviews')
      .select(`
        *,
        titles (id, title, poster_path, type)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    { enabled: !!userId }
  );
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (review: any) => supabase.from('reviews').insert(review).select().single(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['reviews'] });
      },
    }
  );
}

export function useLikeReview() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async ({ reviewId, userId }: { reviewId: string; userId: string }) => {
      const { data: existing } = await supabase
        .from('likes')
        .select('id')
        .eq('review_id', reviewId)
        .eq('user_id', userId)
        .single();

      if (existing) {
        return supabase.from('likes').delete().eq('id', existing.id);
      } else {
        return supabase.from('likes').insert({ review_id: reviewId, user_id: userId });
      }
    },
    {
      onMutate: async ({ reviewId, userId }) => {
        await queryClient.cancelQueries({ queryKey: ['reviews'] });
        const previousReviews = queryClient.getQueryData(['reviews']);
        queryClient.setQueryData(['reviews'], (old: any) => {
          if (!old) return old;
          return old.map((review: any) => {
            if (review.id !== reviewId) return review;
            const hasLike = review.user_like;
            return {
              ...review,
              likes_count: hasLike ? review.likes_count - 1 : review.likes_count + 1,
              user_like: !hasLike,
            };
          });
        });
        return { previousReviews };
      },
      onError: (err, vars, context) => {
        if (context?.previousReviews) {
          queryClient.setQueryData(['reviews'], context.previousReviews);
        }
      },
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: ['reviews'] });
      },
    }
  );
}

// ============================================================================
// Theory Hooks
// ============================================================================

export function useTheories(titleId: number) {
  return useSupabaseQuery(
    ['theories', titleId],
    () => supabase
      .from('theories')
      .select(`
        *,
        user:profiles!user_id (id, username, display_name, avatar_url)
      `)
      .eq('title_id', titleId)
      .eq('is_private', false)
      .order('created_at', { ascending: false })
  );
}

export function useUserTheories(userId: string) {
  return useSupabaseQuery(
    ['theories', 'user', userId],
    () => supabase
      .from('theories')
      .select(`
        *,
        titles (id, title, poster_path, type)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    { enabled: !!userId }
  );
}

export function useCreateTheory() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (theory: any) => supabase.from('theories').insert(theory).select().single(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['theories'] });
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
      .eq('follower_id', userId)
      .eq('following_id', targetId)
      .single(),
    { enabled: !!userId && !!targetId }
  );
}

export function useFollowers(userId: string) {
  return useSupabaseQuery(
    ['followers', userId],
    () => supabase
      .from('follows')
      .select(`
        *,
        follower:profiles!follower_id (id, username, display_name, avatar_url)
      `)
      .eq('following_id', userId)
      .order('created_at', { ascending: false }),
    { enabled: !!userId }
  );
}

export function useFollowing(userId: string) {
  return useSupabaseQuery(
    ['following', userId],
    () => supabase
      .from('follows')
      .select(`
        *,
        following:profiles!following_id (id, username, display_name, avatar_url)
      `)
      .eq('follower_id', userId)
      .order('created_at', { ascending: false }),
    { enabled: !!userId }
  );
}

export function useToggleFollow() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async ({ followerId, followingId }: { followerId: string; followingId: string }) => {
      const { data: existing } = await supabase
        .from('follows')
        .select('id')
        .eq('follower_id', followerId)
        .eq('following_id', followingId)
        .single();

      if (existing) {
        return supabase.from('follows').delete().eq('id', existing.id);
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
      .eq('user_id', userId)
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
      .eq('user_id', userId)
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
// Profile Hooks
// ============================================================================

export function useProfile(userId: string | null) {
  return useSupabaseQuery(
    ['profile', userId],
    () => supabase.from('profiles').select('*').eq('id', userId).single(),
    { enabled: !!userId }
  );
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useSupabaseMutation(
    async (profile: any) => supabase.from('profiles').update(profile).eq('id', profile.id).select().single(),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['profile'] });
      },
    }
  );
}

export function useUploadAvatar() {
  return useSupabaseMutation(
    async ({ userId, file }: { userId: string; file: File }) => {
      const fileName = `${userId}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName);
      return { url: publicUrl };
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