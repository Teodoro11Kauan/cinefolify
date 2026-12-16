import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@cinefolify/api/supabase-client';
import type { Tables, TablesUpdate } from '@cinefolify/core/db.types';
import { USERNAME_RE } from '../utils/validation';
import { useSupabaseMutation } from './base';

export type UsernameStatus = 'idle' | 'invalid' | 'checking' | 'available' | 'taken' | 'mine';

/**
 * Disponibilidade de username (use com o valor já "debounced").
 * Compara em minúsculas, igual ao índice único do banco.
 */
export function useUsernameAvailability(username: string, currentUserId: string | null) {
  const value = username.trim().toLowerCase();
  const valid = USERNAME_RE.test(value);
  const query = useQuery({
    queryKey: ['username-available', value],
    enabled: valid,
    staleTime: 1000 * 30,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id').eq('username', value).limit(1);
      if (error) throw error;
      return data?.[0]?.id ?? null;
    },
  });
  let status: UsernameStatus = 'idle';
  if (!value) status = 'idle';
  else if (!valid) status = 'invalid';
  else if (query.isLoading || query.isFetching) status = 'checking';
  else if (query.data === null) status = 'available';
  else if (query.data === currentUserId) status = 'mine';
  else if (query.data) status = 'taken';
  return { status, error: query.error };
}

export interface OnboardingInput {
  userId: string;
  username: string;
  displayName: string;
  bio?: string | null;
  favoriteGenres: number[];
}

/** Fecha o onboarding: grava username, nome, bio, gêneros e a data. */
export function useCompleteOnboarding() {
  const qc = useQueryClient();
  return useSupabaseMutation<Tables<'profiles'>, OnboardingInput>(
    async ({ userId, username, displayName, bio, favoriteGenres }) =>
      supabase
        .from('profiles')
        .update({
          username: username.trim().toLowerCase(),
          display_name: displayName.trim() || username.trim(),
          bio: bio?.trim() || null,
          favorite_genres: favoriteGenres,
          onboarded_at: new Date().toISOString(),
        } as TablesUpdate<'profiles'>)
        .eq('id', userId)
        .select()
        .single(),
    {
      onSuccess: (profile) => {
        qc.setQueryData(['profile', profile.id], profile);
        qc.invalidateQueries({ queryKey: ['profile'] });
        qc.invalidateQueries({ queryKey: ['username-available'] });
      },
    }
  );
}

/** Perfil por username (rota /u/<username>). */
export function useProfileByUsername(username: string | null) {
  return useQuery({
    queryKey: ['profile', 'by-username', username?.toLowerCase() ?? null],
    enabled: !!username,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('username', username!.toLowerCase()).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

/** Seguidores e seguindo (RPC get_follow_counts). */
export function useFollowCounts(userId: string | null) {
  return useQuery({
    queryKey: ['follow-counts', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_follow_counts', { user_uuid: userId! });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      return { followers: Number(row?.followers_count ?? 0), following: Number(row?.following_count ?? 0) };
    },
  });
}

/**
 * Exclui a conta de quem está logado: apaga os avatares no Storage (o banco
 * não alcança os arquivos), chama `delete_my_account` (o resto sai em cascata),
 * encerra a sessão e limpa o cache local.
 */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useSupabaseMutation<null, { userId: string }>(async ({ userId }) => {
    const bucket = supabase.storage.from('avatars');
    const { data: files } = await bucket.list(userId, { limit: 100 });
    if (files?.length) {
      const { error: removeError } = await bucket.remove(files.map((f) => `${userId}/${f.name}`));
      if (removeError) return { data: null, error: removeError };
    }
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return { data: null, error };
    // A sessão já não vale: sai só deste aparelho, sem chamar o servidor
    await supabase.auth.signOut({ scope: 'local' });
    queryClient.clear();
    return { data: null, error: null };
  });
}
