import { useAuth } from '@cinefolify/api/supabase-provider';
import { useProfile } from '@cinefolify/core/hooks';

/** Usuário logado + profile (com o cache do React Query). */
export function useMe() {
  const auth = useAuth();
  const userId = auth.user?.id ?? null;
  const profileQuery = useProfile(userId);
  return {
    ...auth,
    userId,
    profile: profileQuery.data ?? null,
    profileQuery,
  };
}

export function displayNameOf(p: { display_name?: string | null; username?: string | null } | null | undefined) {
  return p?.display_name?.trim() || p?.username || 'Alguém';
}
