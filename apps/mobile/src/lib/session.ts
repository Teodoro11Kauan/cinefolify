import { Alert } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { useProfile } from '@cinefolify/core/hooks';

/** Usuário logado + profile. */
export function useMe() {
  const { user, loading } = useAuth();
  const profile = useProfile(user?.id ?? null);
  return {
    user,
    userId: user?.id ?? null,
    profile: profile.data ?? null,
    profileLoading: profile.isLoading,
    loading,
  };
}

/** Garante login antes de uma ação; oferece ir para a tela de entrar. */
export function useRequireUser() {
  const { user } = useAuth();
  const router = useRouter();
  return (): string | null => {
    if (user) return user.id;
    Alert.alert('Entre para continuar', 'Você precisa de uma conta para isso.', [
      { text: 'Agora não', style: 'cancel' },
      { text: 'Entrar', onPress: () => router.push('/login' as Href) },
    ]);
    return null;
  };
}

/** Nome para exibir: nome, @username ou "Alguém". */
export function displayName(p: { display_name?: string | null; username?: string | null } | null | undefined) {
  return p?.display_name || (p?.username ? `@${p.username}` : 'Alguém');
}
