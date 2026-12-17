import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFeed, useUserTitles, type FeedItem, type FeedScope } from '@cinefolify/core/hooks';
import { entryProgress, titleRouteId, type ListEntry } from '@cinefolify/core/utils';
import { Avatar, Button, Segmented, Skeleton, Text } from '@cinefolify/ui';
import { ContentCard, fromFeed } from '../../src/components/ContentCard';
import { Poster } from '../../src/components/Poster';
import { EmptyState, Enter, ProgressBar } from '../../src/components/bits';
import { useMe } from '../../src/lib/session';

const mascot = require('../../assets/brand/mascot.png');

function greeting(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export default function FeedScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userId, profile } = useMe();
  const [scope, setScope] = useState<FeedScope>('following');
  const feed = useFeed(userId, scope);
  const watching = useUserTitles(userId, 'watching');
  const items = useMemo(() => feed.data?.pages.flat() ?? [], [feed.data]);
  const firstName = (profile?.display_name || profile?.username || '').split(' ')[0];

  const continueWatching = ((watching.data ?? []) as unknown as ListEntry[]).filter((e) => e.titles).slice(0, 10);

  const header = (
    <View className="gap-6 pb-4" style={{ paddingTop: insets.top + 12 }}>
      <View className="flex-row items-start justify-between px-5">
        <View className="flex-1 gap-0.5 pr-4">
          <Text className="text-body-sm text-fg-muted">{greeting()}{firstName ? ',' : ''}</Text>
          <Text className="text-display-sm" numberOfLines={1}>
            {firstName || 'cinéfilo'}
          </Text>
        </View>
        <Pressable onPress={() => router.push('/profile' as Href)} accessibilityRole="button" accessibilityLabel="Seu perfil">
          <Avatar source={profile?.avatar_url ? { uri: profile.avatar_url } : undefined} fallback={firstName || '?'} size="md" />
        </Pressable>
      </View>

      {continueWatching.length > 0 && (
        <View className="gap-3">
          <Text className="px-5 text-heading-sm">Continue de onde parou</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 px-5">
            {continueWatching.map((e, i) => (
              <Enter key={e.id} index={i}>
                <Pressable
                  onPress={() => router.push(`/title/${titleRouteId(e.titles!.type, e.titles!.tmdb_id)}` as Href)}
                  className="w-[104px] gap-1.5 active:opacity-80"
                  accessibilityRole="link"
                  accessibilityLabel={`${e.titles!.title}, ${Math.round(entryProgress(e) * 100)}% visto`}
                >
                  <Poster path={e.titles!.poster_path} title={e.titles!.title} width={104} />
                  <ProgressBar value={entryProgress(e)} />
                  <Text className="text-caption" numberOfLines={1}>
                    {e.titles!.title}
                  </Text>
                </Pressable>
              </Enter>
            ))}
          </ScrollView>
        </View>
      )}

      <View className="px-5">
        <Segmented
          value={scope}
          onChange={setScope}
          options={[
            { value: 'following', label: 'Quem eu sigo' },
            { value: 'everyone', label: 'Todo mundo' },
          ]}
          accessibilityLabel="De quem ver publicações"
        />
      </View>
    </View>
  );

  const empty = feed.isLoading ? (
    <View className="gap-3 px-5">
      <Skeleton height={170} />
      <Skeleton height={170} />
      <Skeleton height={120} />
    </View>
  ) : feed.isError ? (
    <EmptyState
      icon="cloud-offline-outline"
      title="O feed não carregou"
      description={feed.error?.message}
      action={<Button onPress={() => feed.refetch()}>Tentar de novo</Button>}
    />
  ) : scope === 'following' ? (
    <View className="items-center gap-2 px-8 pt-6">
      <Image source={mascot} style={{ width: 96, height: 90 }} resizeMode="contain" accessible={false} />
      <Text className="text-center text-heading-sm">Por aqui ainda está calmo.</Text>
      <Text className="text-center text-body-sm text-fg-muted">
        Quando quem você segue publicar reviews e teorias, elas aparecem aqui. Encontre seus amigos pelo nome ou pelo @usuário.
      </Text>
      <View className="mt-3 w-full gap-2">
        <Button onPress={() => router.push(`/search?tipo=people&t=${Date.now()}` as Href)}>Encontrar pessoas</Button>
        <Button variant="ghost" onPress={() => setScope('everyone')}>
          Ver publicações de todo mundo
        </Button>
      </View>
    </View>
  ) : (
    <EmptyState icon="sparkles-outline" title="Ninguém publicou nada ainda." description="Que tal ser a primeira review do Cinefolify?" action={<Button onPress={() => router.push('/search' as Href)}>Escolher um título</Button>} />
  );

  return (
    <View className="flex-1 bg-bg">
      <FlatList<FeedItem>
        data={items}
        keyExtractor={(item) => `${item.type}-${item.id}`}
        renderItem={({ item, index }) => {
          const card = <ContentCard item={fromFeed(item)} currentUserId={userId} showTitle />;
          return <View className="px-5 pb-3">{index < 6 ? <Enter index={index}>{card}</Enter> : card}</View>;
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          feed.isFetchingNextPage ? (
            <View className="py-6">
              <ActivityIndicator color="#F4743B" />
            </View>
          ) : items.length > 0 && !feed.hasNextPage ? (
            <Text className="py-8 text-center text-caption text-fg-subtle">Isso é tudo por enquanto.</Text>
          ) : null
        }
        onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
        onEndReachedThreshold={0.6}
        refreshControl={
          <RefreshControl
            refreshing={feed.isRefetching && !feed.isFetchingNextPage}
            onRefresh={() => {
              feed.refetch();
              watching.refetch();
            }}
            tintColor="#F4743B"
            progressViewOffset={insets.top}
          />
        }
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
