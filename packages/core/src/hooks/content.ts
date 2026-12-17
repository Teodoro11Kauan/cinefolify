import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@cinefolify/api/supabase-client';
import type { Json, Tables, TablesInsert, TablesUpdate } from '@cinefolify/core/db.types';
import { NIL_UUID, useSupabaseMutation, useSupabaseQuery, withUserLike } from './base';
import { removeEntityEverywhere, restoreSnapshot } from './cache';
import type { ProfileSummary } from './index';

type TitleRef = Pick<Tables<'titles'>, 'id' | 'tmdb_id' | 'title' | 'poster_path' | 'backdrop_path' | 'type'>;

const TITLE_EMBED = 'titles (id, tmdb_id, title, poster_path, backdrop_path, type)';
const USER_EMBED = 'user:profiles!user_id (id, username, display_name, avatar_url)';

// ============================================================================
// Review
// ============================================================================

export type ReviewDetail = Tables<'reviews'> & {
  user: ProfileSummary | null;
  titles: TitleRef | null;
  user_like: boolean;
};

export function useReview(id: string | null, currentUserId?: string | null) {
  return useSupabaseQuery<ReviewDetail | null>(
    ['review', id, currentUserId ?? null],
    async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select(`*, ${USER_EMBED}, ${TITLE_EMBED}, my_likes:likes!review_id (id)`)
        .eq('id', id!)
        .eq('my_likes.user_id', currentUserId ?? NIL_UUID)
        .maybeSingle();
      return { data: data ? withUserLike([data as any])[0] : null, error };
    },
    { enabled: !!id }
  );
}

export type ReviewInput = Pick<
  TablesInsert<'reviews'>,
  'content' | 'rating_overall' | 'rating_criteria' | 'spoilers' | 'visibility' | 'season_number' | 'episode_number'
>;

export function useUpdateReview() {
  const qc = useQueryClient();
  return useSupabaseMutation<Tables<'reviews'>, { id: string } & Partial<ReviewInput>>(
    async ({ id, ...patch }) =>
      supabase
        .from('reviews')
        .update({ ...patch, edited_at: new Date().toISOString() } as TablesUpdate<'reviews'>)
        .eq('id', id)
        .select()
        .single(),
    {
      onSuccess: (row) => {
        qc.invalidateQueries({ queryKey: ['review', row.id] });
        qc.invalidateQueries({ queryKey: ['reviews'] });
        qc.invalidateQueries({ queryKey: ['feed'] });
      },
    }
  );
}

// ============================================================================
// Teoria
// ============================================================================

export type TheoryDetail = Tables<'theories'> & {
  user: ProfileSummary | null;
  titles: TitleRef | null;
  user_like: boolean;
};

export function useTheory(id: string | null, currentUserId?: string | null) {
  return useSupabaseQuery<TheoryDetail | null>(
    ['theory', id, currentUserId ?? null],
    async () => {
      const { data, error } = await supabase
        .from('theories')
        .select(`*, ${USER_EMBED}, ${TITLE_EMBED}, my_likes:likes!theory_id (id)`)
        .eq('id', id!)
        .eq('my_likes.user_id', currentUserId ?? NIL_UUID)
        .maybeSingle();
      return { data: data ? withUserLike([data as any])[0] : null, error };
    },
    { enabled: !!id }
  );
}

export type TheoryInput = Pick<TablesInsert<'theories'>, 'name' | 'markdown_content' | 'visibility' | 'type' | 'season_number' | 'episode_number'> & {
  canvas_json?: Json | null;
};

export function useUpdateTheory() {
  const qc = useQueryClient();
  return useSupabaseMutation<Tables<'theories'>, { id: string } & Partial<TheoryInput>>(
    async ({ id, ...patch }) =>
      supabase
        .from('theories')
        .update({ ...patch, edited_at: new Date().toISOString() } as TablesUpdate<'theories'>)
        .eq('id', id)
        .select()
        .single(),
    {
      onSuccess: (row) => {
        qc.invalidateQueries({ queryKey: ['theory', row.id] });
        qc.invalidateQueries({ queryKey: ['theories'] });
        qc.invalidateQueries({ queryKey: ['feed'] });
      },
    }
  );
}

export function useDeleteTheory() {
  const qc = useQueryClient();
  return useSupabaseMutation<null, string, { snapshot: ReturnType<typeof removeEntityEverywhere> }>(
    async (id) => supabase.from('theories').delete().eq('id', id),
    {
      onMutate: async (id) => ({ snapshot: removeEntityEverywhere(qc, id) }),
      onError: (_e, _v, ctx) => restoreSnapshot(qc, ctx?.snapshot),
      onSettled: () => {
        qc.invalidateQueries({ queryKey: ['theories'] });
        qc.invalidateQueries({ queryKey: ['feed'] });
      },
    }
  );
}
