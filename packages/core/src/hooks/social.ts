import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@cinefolify/api/supabase-client';
import type { Tables, TablesInsert } from '@cinefolify/core/db.types';
import { NIL_UUID, useSupabaseMutation, useSupabaseQuery, withUserLike } from './base';
import { patchEntityEverywhere, removeEntityEverywhere, restoreSnapshot } from './cache';
import type { ProfileSummary } from './index';

// ============================================================================
// Likes (review, teoria, comentário)
// ============================================================================

export type LikeTarget = 'review' | 'theory' | 'comment';

const LIKE_COLUMN = { review: 'review_id', theory: 'theory_id', comment: 'comment_id' } as const;

export interface ToggleLikeVars {
  target: LikeTarget;
  id: string;
  userId: string;
  /** Estado que a tela mostra agora. Sem ele, o hook consulta o banco antes. */
  liked?: boolean;
}

/**
 * Curtir/descurtir com resposta imediata: atualiza contador e coração em todos
 * os caches (lista do título, feed, detalhe) e desfaz se o servidor recusar.
 * O contador real é mantido por trigger no banco.
 */
export function useToggleLike() {
  const qc = useQueryClient();
  return useSupabaseMutation<null, ToggleLikeVars, { snapshot: ReturnType<typeof patchEntityEverywhere>; wasLiked: boolean }>(
    async ({ target, id, userId, liked }) => {
      const column = LIKE_COLUMN[target];
      let isLiked = liked;
      if (isLiked === undefined) {
        const { data } = await supabase.from('likes').select('id').eq(column, id).eq('user_id', userId).maybeSingle();
        isLiked = !!data;
      }
      if (isLiked) {
        return supabase.from('likes').delete().eq(column, id).eq('user_id', userId);
      }
      const row: TablesInsert<'likes'> = { user_id: userId };
      row[column] = id;
      const res = await supabase.from('likes').insert(row);
      // 23505: já existia (dois toques rápidos) — o estado final é "curtido", então tudo certo
      if (res.error?.code === '23505') return { data: null, error: null };
      return res;
    },
    {
      onMutate: async ({ id, liked }) => {
        await qc.cancelQueries({ queryKey: ['feed'] });
        let wasLiked = !!liked;
        const snapshot = patchEntityEverywhere(qc, id, (item) => {
          const current = liked ?? !!item.user_like;
          wasLiked = current;
          const count = Number(item.likes_count ?? 0);
          return { ...item, user_like: !current, likes_count: current ? Math.max(0, count - 1) : count + 1 };
        });
        return { snapshot, wasLiked };
      },
      onError: (_e, _v, ctx) => restoreSnapshot(qc, ctx?.snapshot),
    }
  );
}

// ============================================================================
// Comentários
// ============================================================================

export type CommentRow = Tables<'comments'>;
export type CommentWithUser = CommentRow & { user: ProfileSummary | null; user_like: boolean };

export type CommentParent = { kind: 'review' | 'theory'; id: string };

const PARENT_COLUMN = { review: 'review_id', theory: 'theory_id' } as const;

export function commentsKey(parent: CommentParent | null) {
  return ['comments', parent?.kind ?? null, parent?.id ?? null] as const;
}

export function useComments(parent: CommentParent | null, currentUserId?: string | null) {
  return useSupabaseQuery<CommentWithUser[]>(
    [...commentsKey(parent), currentUserId ?? null],
    async () => {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          *,
          user:profiles!user_id (id, username, display_name, avatar_url),
          my_likes:likes!comment_id (id)
        `)
        .eq(PARENT_COLUMN[parent!.kind], parent!.id)
        .eq('my_likes.user_id', currentUserId ?? NIL_UUID)
        .order('created_at', { ascending: true })
        .limit(500);
      return { data: data ? withUserLike(data as any[]) : null, error };
    },
    { enabled: !!parent?.id }
  );
}

export function useCreateComment() {
  const qc = useQueryClient();
  return useSupabaseMutation<CommentWithUser, { parent: CommentParent; userId: string; content: string; parentCommentId?: string | null }>(
    async ({ parent, userId, content, parentCommentId }) => {
      const row: TablesInsert<'comments'> = {
        user_id: userId,
        content: content.trim(),
        parent_id: parentCommentId ?? null,
      };
      row[PARENT_COLUMN[parent.kind]] = parent.id;
      const { data, error } = await supabase
        .from('comments')
        .insert(row)
        .select(`*, user:profiles!user_id (id, username, display_name, avatar_url)`)
        .single();
      return { data: data ? { ...data, user_like: false } : null, error };
    },
    {
      onSuccess: (comment, { parent }) => {
        qc.setQueriesData({ queryKey: commentsKey(parent) }, (old: unknown) =>
          Array.isArray(old) ? [...old, comment] : old
        );
        patchEntityEverywhere(qc, parent.id, (item) => ({ ...item, comments_count: Number(item.comments_count ?? 0) + 1 }));
      },
    }
  );
}

export function useDeleteComment() {
  const qc = useQueryClient();
  return useSupabaseMutation<null, { comment: Pick<CommentRow, 'id' | 'review_id' | 'theory_id'> }, { snapshot: ReturnType<typeof removeEntityEverywhere> }>(
    // RLS: autor do comentário ou dono da review/teoria
    async ({ comment }) => supabase.from('comments').delete().eq('id', comment.id),
    {
      onMutate: async ({ comment }) => {
        const snapshot = removeEntityEverywhere(qc, comment.id);
        const parentId = comment.review_id ?? comment.theory_id;
        if (parentId) {
          snapshot.push(
            ...patchEntityEverywhere(qc, parentId, (item) => ({
              ...item,
              comments_count: Math.max(0, Number(item.comments_count ?? 0) - 1),
            }))
          );
        }
        return { snapshot };
      },
      onError: (_e, _v, ctx) => restoreSnapshot(qc, ctx?.snapshot),
    }
  );
}
