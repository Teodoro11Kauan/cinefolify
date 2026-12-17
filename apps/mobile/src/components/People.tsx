import { Keyboard, Pressable, ScrollView, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useFollowButton, useFollowingIds, usePeopleSearch, useSuggestedPeople } from '@cinefolify/core/hooks';
import type { Person } from '@cinefolify/core/utils';
import { Avatar, Button, Skeleton, Text, useToast } from '@cinefolify/ui';
import { EmptyState } from './bits';
import { displayName, useMe } from '../lib/session';

function FollowButton({ person, isFollowing, disabled }: { person: Person; isFollowing: boolean; disabled: boolean }) {
  const router = useRouter();
  const { userId } = useMe();
  const { toast } = useToast();
  const { following, press } = useFollowButton(userId, person.id, isFollowing, (e) =>
    toast({ type: 'error', title: 'Não deu para seguir', description: e.message })
  );
  const onPress = () => {
    if (!userId) {
      router.push('/login' as Href);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    press();
  };
  return (
    <Button size="sm" variant={following ? 'outline' : 'primary'} disabled={disabled} onPress={onPress} accessibilityLabel={`${following ? 'Deixar de seguir' : 'Seguir'} ${displayName(person)}`}>
      {following ? 'Seguindo' : 'Seguir'}
    </Button>
  );
}

/** Pessoas com botão de seguir na própria linha. `reason`: por que foi sugerida. */
export function PeopleList({ people, onOpen }: { people: (Person & { reason?: string | null })[]; onOpen?: () => void }) {
  const router = useRouter();
  const { userId } = useMe();
  const { ids, isLoading } = useFollowingIds(userId);
  return (
    <View className="gap-1">
      {people.map((p) => {
        const detail = p.reason ?? p.bio;
        return (
          <View key={p.id} className="flex-row items-center gap-3 py-2">
            <Pressable
              onPress={() => {
                onOpen?.();
                router.push(`/u/${p.username}` as Href);
              }}
              className="flex-1 flex-row items-center gap-3 active:opacity-70"
              accessibilityRole="link"
              accessibilityLabel={`Perfil de ${displayName(p)}`}
            >
              <Avatar source={p.avatar_url ? { uri: p.avatar_url } : undefined} fallback={displayName(p)} size="md" />
              <View className="flex-1">
                <Text className="text-body-md font-semibold" numberOfLines={1}>
                  {displayName(p)}
                </Text>
                <Text className="text-caption text-fg-muted" numberOfLines={1}>
                  @{p.username}
                </Text>
                {detail ? (
                  <Text className="text-caption text-fg-muted" numberOfLines={1}>
                    {detail}
                  </Text>
                ) : null}
              </View>
            </Pressable>
            {p.id !== userId && <FollowButton person={p} isFollowing={ids.has(p.id)} disabled={isLoading} />}
          </View>
        );
      })}
    </View>
  );
}

/** Aba Pessoas da busca: resultados ou, sem busca, sugestões de quem seguir. */
export function PeopleResults({ searching, query, term }: { searching: boolean; query: ReturnType<typeof usePeopleSearch>; term: string }) {
  const { userId } = useMe();
  const suggested = useSuggestedPeople(userId);
  const active = searching ? query : suggested;
  return (
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerClassName="gap-3 px-5 pb-24 pt-2">
      {!searching && <Text className="text-heading-sm">Sugestões para seguir</Text>}
      {active.isLoading ? (
        <View className="gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={52} />
          ))}
        </View>
      ) : active.isError ? (
        <EmptyState icon="cloud-offline-outline" title="Não carregou as pessoas" description="Confira a conexão e tente de novo." />
      ) : active.data?.length ? (
        <PeopleList people={active.data} onOpen={Keyboard.dismiss} />
      ) : searching ? (
        <EmptyState icon="people-outline" title={`Ninguém com "${term}"`} description="Confira a grafia ou peça o @usuário para a pessoa." />
      ) : (
        <EmptyState icon="people-outline" title="Sem sugestões por enquanto" description="Busque pelo nome ou pelo @usuário de alguém." />
      )}
    </ScrollView>
  );
}
