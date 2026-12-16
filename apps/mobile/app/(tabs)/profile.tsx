import { View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Skeleton, Text } from '@cinefolify/ui';
import { ProfileView } from '../../src/components/ProfileView';
import { EmptyState, IconButton } from '../../src/components/bits';
import { useMe } from '../../src/lib/session';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { userId, profile, profileLoading } = useMe();

  const topBar = (
    <View className="flex-row items-center justify-between px-5 pb-2" style={{ paddingTop: insets.top + 8 }}>
      <Text className="text-heading-md">Perfil</Text>
      <IconButton icon="settings-outline" label="Configurações" onPress={() => router.push('/settings' as Href)} />
    </View>
  );

  if (profileLoading) {
    return (
      <View className="flex-1 bg-bg">
        {topBar}
        <View className="gap-4 px-5">
          <View className="flex-row items-center gap-5">
            <Skeleton width={88} height={88} circle />
            <Skeleton height={40} style={{ flex: 1 }} />
          </View>
          <Skeleton height={32} width="60%" />
          <Skeleton height={44} />
        </View>
      </View>
    );
  }

  if (!profile || !userId) {
    return (
      <View className="flex-1 bg-bg">
        {topBar}
        <EmptyState
          icon="person-circle-outline"
          title="Seu perfil não carregou"
          description="Confira a conexão e puxe para atualizar."
          action={<Button onPress={() => router.replace('/' as Href)}>Voltar ao início</Button>}
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-bg">
      <ProfileView profile={profile} isMe currentUserId={userId} topBar={topBar} />
    </View>
  );
}
