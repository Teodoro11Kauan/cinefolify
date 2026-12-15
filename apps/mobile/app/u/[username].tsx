import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useProfileByUsername } from '@cinefolify/core/hooks';
import { Skeleton } from '@cinefolify/ui';
import { ProfileView } from '../../src/components/ProfileView';
import { EmptyState, ScreenHeader } from '../../src/components/bits';
import { useMe } from '../../src/lib/session';

export default function UserProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { userId } = useMe();
  const { data: profile, isLoading, error } = useProfileByUsername(username ?? null);

  if (isLoading) {
    return (
      <View className="flex-1 bg-bg">
        <ScreenHeader />
        <View className="gap-4 px-5">
          <Skeleton width={88} height={88} circle />
          <Skeleton height={32} width="60%" />
          <Skeleton height={44} />
        </View>
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View className="flex-1 bg-bg">
        <ScreenHeader />
        <EmptyState
          icon="person-outline"
          title={error ? 'Perfil não carregou' : `@${username} não existe`}
          description={error ? 'Confira a conexão.' : 'Pode ter trocado de nome de usuário.'}
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-bg">
      <ProfileView profile={profile} isMe={profile.id === userId} currentUserId={userId} topBar={<ScreenHeader transparent subtitle={`@${profile.username}`} />} />
    </View>
  );
}
