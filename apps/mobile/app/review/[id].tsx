import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDeleteReview, useReview, useSpoilerCheck, useSpoilerReveal, useToggleLike } from '@cinefolify/core/hooks';
import { formatDate, formatRelativeTime, parseCriteriaScores, titleRouteId } from '@cinefolify/core/utils';
import { ActionSheet, Avatar, Button, RatingStars, Skeleton, Text, formatRating, useThemeColors, useToast } from '@cinefolify/ui';
import { Markdown, SpoilerGate } from '../../src/components/Markdown';
import { Comments } from '../../src/components/Comments';
import { Poster } from '../../src/components/Poster';
import { EmptyState, IconButton, LikeButton, ScreenHeader, VisibilityTag } from '../../src/components/bits';
import { shareContent } from '../../src/lib/native';
import { displayName, useMe } from '../../src/lib/session';

export default function ReviewDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const { toast } = useToast();
  const { userId } = useMe();
  const { data: review, isLoading, error, refetch, isRefetching } = useReview(id ?? null, userId);
  const like = useToggleLike();
  const remove = useDeleteReview();
  const [menu, setMenu] = useState(false);
  const [revealed, reveal] = useSpoilerReveal(id ?? '');
  const checkSpoiler = useSpoilerCheck(userId);

  if (isLoading) {
    return (
      <View className="flex-1 bg-bg">
        <ScreenHeader title="Review" />
        <View className="gap-4 p-5">
          <Skeleton height={72} />
          <Skeleton height={24} width="40%" />
          <Skeleton height={180} />
        </View>
      </View>
    );
  }
  if (error || !review) {
    return (
      <View className="flex-1 bg-bg">
        <ScreenHeader title="Review" />
        <EmptyState
          icon="eye-off-outline"
          title="Essa review não está disponível"
          description={error ? 'Não carregou. Confira a conexão.' : 'Pode ter sido apagada ou ser só para seguidores.'}
          action={error ? <Button onPress={() => refetch()}>Tentar de novo</Button> : undefined}
        />
      </View>
    );
  }

  const mine = review.user_id === userId;
  const author = mine ? 'Você' : displayName(review.user);
  const t = review.titles;
  const criteria = parseCriteriaScores(review.rating_criteria);
  const spoiler = checkSpoiler({ kind: 'review', titleId: review.title_id, titleType: t?.type, season: review.season_number, episode: review.episode_number, isOwner: mine });
  const ahead = spoiler.hidden && !revealed;
  const hidden = ahead || (!!review.spoilers && !revealed && !mine);

  const share = () =>
    t &&
    shareContent({
      kind: 'review',
      titleName: t.title,
      type: t.type,
      tmdbId: t.tmdb_id,
      author: review.user?.username,
      rating: Number(review.rating_overall),
      body: review.content,
      season: review.season_number,
      episode: review.episode_number,
    });

  const confirmDelete = () =>
    Alert.alert('Excluir review?', 'Some do título, do seu perfil e do feed. Os comentários vão junto.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () =>
          remove.mutate(review.id, {
            onSuccess: () => {
              toast({ type: 'success', title: 'Review excluída' });
              router.canGoBack() ? router.back() : router.replace('/');
            },
            onError: (e) => toast({ type: 'error', title: 'Não deu para excluir', description: e.message }),
          }),
      },
    ]);

  return (
    <KeyboardAvoidingView className="flex-1 bg-bg" behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
      <ScreenHeader
        title="Review"
        right={
          <View className="flex-row">
            {t && !ahead ? <IconButton icon="share-outline" label="Compartilhar" onPress={share} /> : null}
            {mine ? <IconButton icon="ellipsis-horizontal" label="Mais opções" onPress={() => setMenu(true)} /> : null}
          </View>
        }
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-6 px-5 pb-16 pt-2"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#F4743B" />}
      >
        {t && (
          <Pressable
            onPress={() => router.push(`/title/${titleRouteId(t.type, t.tmdb_id)}` as Href)}
            className="flex-row items-center gap-4 active:opacity-70"
            accessibilityRole="link"
            accessibilityLabel={`Abrir ${t.title}`}
          >
            <Poster path={t.poster_path} title={t.title} size="sm" />
            <View className="flex-1 gap-1">
              <Text className="text-caption uppercase tracking-widest text-fg-subtle">
                {t.type === 'movie' ? 'Filme' : 'Série'}
                {review.season_number ? `  ·  T${review.season_number}${review.episode_number ? `E${review.episode_number}` : ''}` : ''}
              </Text>
              <Text className="text-heading-md" numberOfLines={3}>
                {t.title}
              </Text>
            </View>
          </Pressable>
        )}

        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => review.user?.username && router.push(`/u/${review.user.username}` as Href)} accessibilityRole="link" accessibilityLabel={`Perfil de ${author}`}>
            <Avatar source={review.user?.avatar_url ? { uri: review.user.avatar_url } : undefined} fallback={author} size="md" />
          </Pressable>
          <View className="flex-1">
            <Text className="text-body-md font-semibold">{author}</Text>
            <View className="flex-row flex-wrap items-center gap-x-2">
              <Text className="text-caption text-fg-muted">
                {review.created_at ? formatDate(review.created_at, "d 'de' MMM yyyy") : ''}
                {review.edited_at ? ` · editada ${formatRelativeTime(review.edited_at)}` : ''}
              </Text>
              <VisibilityTag visibility={review.visibility} />
            </View>
          </View>
        </View>

        <View className="flex-row items-end gap-4">
          <Text className="font-display text-display-lg leading-none text-accent-text">{formatRating(Number(review.rating_overall))}</Text>
          <View className="gap-1 pb-1">
            <RatingStars rating={Number(review.rating_overall)} size={18} />
            <Text className="text-caption text-fg-muted">de 10</Text>
          </View>
        </View>

        {criteria.length > 0 && (
          <View className="gap-2 rounded-2xl bg-bg-subtle p-4">
            {criteria.map((c) => (
              <View key={c.id} className="flex-row items-center gap-3">
                <Text className="w-28 text-body-sm" numberOfLines={1}>
                  {c.name}
                </Text>
                <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                  <View className="h-full rounded-full bg-secondary" style={{ width: `${c.value * 10}%` }} />
                </View>
                <Text className="w-8 text-right text-body-sm font-semibold">{formatRating(c.value)}</Text>
              </View>
            ))}
          </View>
        )}

        <SpoilerGate hidden={hidden} message={spoiler.message} onReveal={reveal}>
          <Markdown source={review.content} />
        </SpoilerGate>

        <View className="flex-row items-center gap-6 border-y border-border-subtle py-2">
          <LikeButton
            liked={review.user_like}
            count={review.likes_count ?? 0}
            disabled={!userId}
            onPress={() =>
              userId &&
              like.mutate(
                { target: 'review', id: review.id, userId, liked: review.user_like },
                { onError: (e) => toast({ type: 'error', title: 'Não deu para curtir', description: e.message }) }
              )
            }
          />
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="chatbubble-outline" size={18} color={colors['fg-muted']} />
            <Text className="text-body-sm text-fg-muted">{review.comments_count ?? 0}</Text>
          </View>
        </View>

        {ahead ? (
          <Text className="text-body-sm text-fg-muted">Os comentários aparecem junto com a review.</Text>
        ) : (
          <Comments parent={{ kind: 'review', id: review.id }} parentOwnerId={review.user_id} currentUserId={userId} />
        )}
      </ScrollView>

      <ActionSheet
        visible={menu}
        onClose={() => setMenu(false)}
        options={[
          { label: 'Editar', onPress: () => router.push(`/review/editor?id=${review.id}` as Href) },
          { label: 'Excluir', onPress: confirmDelete, destructive: true },
        ]}
      />
    </KeyboardAvoidingView>
  );
}
