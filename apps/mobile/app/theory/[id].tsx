import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDeleteTheory, useSpoilerCheck, useSpoilerReveal, useTheory, useToggleLike } from '@cinefolify/core/hooks';
import { canvasShapeCount, cn, episodeLabel, extractCanvasText, formatDate, formatRelativeTime, titleRouteId } from '@cinefolify/core/utils';
import { ActionSheet, Avatar, Button, Skeleton, Text, useThemeColors, useToast } from '@cinefolify/ui';
import { Markdown, SpoilerGate } from '../../src/components/Markdown';
import { Comments } from '../../src/components/Comments';
import { Poster } from '../../src/components/Poster';
import { EmptyState, IconButton, LikeButton, ScreenHeader, VisibilityTag } from '../../src/components/bits';
import { shareContent } from '../../src/lib/native';
import { displayName, useMe } from '../../src/lib/session';

export default function TheoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const { toast } = useToast();
  const { userId } = useMe();
  const { data: theory, isLoading, error, refetch, isRefetching } = useTheory(id ?? null, userId);
  const like = useToggleLike();
  const remove = useDeleteTheory();
  const [menu, setMenu] = useState(false);
  const [revealed, reveal] = useSpoilerReveal(id ?? '');
  const checkSpoiler = useSpoilerCheck(userId);

  const canvasBlocks = useMemo(() => (theory?.type === 'canvas' ? extractCanvasText(theory.canvas_json) : []), [theory?.type, theory?.canvas_json]);
  const shapes = useMemo(() => (theory?.type === 'canvas' ? canvasShapeCount(theory.canvas_json) : 0), [theory?.type, theory?.canvas_json]);

  if (isLoading) {
    return (
      <View className="flex-1 bg-bg">
        <ScreenHeader title="Teoria" />
        <View className="gap-4 p-5">
          <Skeleton height={72} />
          <Skeleton height={36} width="70%" />
          <Skeleton height={200} />
        </View>
      </View>
    );
  }
  if (error || !theory) {
    return (
      <View className="flex-1 bg-bg">
        <ScreenHeader title="Teoria" />
        <EmptyState
          icon="eye-off-outline"
          title="Essa teoria não está disponível"
          description={error ? 'Não carregou. Confira a conexão.' : 'Pode ter sido apagada ou ser só para seguidores.'}
          action={error ? <Button onPress={() => refetch()}>Tentar de novo</Button> : undefined}
        />
      </View>
    );
  }

  const mine = theory.user_id === userId;
  const author = mine ? 'Você' : displayName(theory.user);
  const t = theory.titles;
  const tag = episodeLabel(theory.season_number, theory.episode_number);
  const spoiler = checkSpoiler({ kind: 'theory', titleId: theory.title_id, titleType: t?.type, season: theory.season_number, episode: theory.episode_number, isOwner: mine });
  const ahead = spoiler.hidden && !revealed;

  const share = () =>
    t &&
    shareContent({
      kind: 'theory',
      titleName: t.title,
      type: t.type,
      tmdbId: t.tmdb_id,
      author: theory.user?.username,
      name: theory.name,
      body: theory.markdown_content,
      season: theory.season_number,
      episode: theory.episode_number,
    });

  const confirmDelete = () =>
    Alert.alert('Excluir teoria?', theory.type === 'canvas' ? 'O quadro vai junto. Não dá para desfazer.' : 'Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () =>
          remove.mutate(theory.id, {
            onSuccess: () => {
              toast({ type: 'success', title: 'Teoria excluída' });
              router.canGoBack() ? router.back() : router.replace('/');
            },
            onError: (e) => toast({ type: 'error', title: 'Não deu para excluir', description: e.message }),
          }),
      },
    ]);

  return (
    <KeyboardAvoidingView className="flex-1 bg-bg" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader
        title="Teoria"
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
            className="flex-row items-center gap-3 self-start rounded-full bg-bg-subtle py-1.5 pl-1.5 pr-4 active:opacity-70"
            accessibilityRole="link"
            accessibilityLabel={`Abrir ${t.title}`}
          >
            <Poster path={t.poster_path} title={t.title} width={28} rounded="rounded-full" />
            <Text className="text-body-sm font-medium" numberOfLines={1}>
              {t.title}
            </Text>
          </Pressable>
        )}

        <View className="gap-3 border-l-4 border-secondary pl-4">
          <Text className="text-caption font-semibold uppercase tracking-widest text-secondary-text">Teoria{tag ? ` · até ${tag}` : ''}</Text>
          <Text className="text-display-sm">{ahead ? 'Teoria com spoiler' : theory.name}</Text>
        </View>

        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => theory.user?.username && router.push(`/u/${theory.user.username}` as Href)} accessibilityRole="link" accessibilityLabel={`Perfil de ${author}`}>
            <Avatar source={theory.user?.avatar_url ? { uri: theory.user.avatar_url } : undefined} fallback={author} size="md" />
          </Pressable>
          <View className="flex-1">
            <Text className="text-body-md font-semibold">{author}</Text>
            <View className="flex-row flex-wrap items-center gap-x-2">
              <Text className="text-caption text-fg-muted">
                {theory.created_at ? formatDate(theory.created_at, "d 'de' MMM yyyy") : ''}
                {theory.edited_at ? ` · editada ${formatRelativeTime(theory.edited_at)}` : ''}
              </Text>
              <VisibilityTag visibility={theory.visibility} />
            </View>
          </View>
        </View>

        {ahead && <SpoilerGate hidden message={spoiler.message} onReveal={reveal} />}

        {!ahead && theory.type === 'canvas' && (
          <View className="gap-4 rounded-2xl border border-border bg-bg-elevated p-4">
            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-secondary-light">
                <Ionicons name="easel-outline" size={20} color={colors['secondary-text']} />
              </View>
              <View className="flex-1">
                <Text className="text-body-md font-semibold">Quadro visual</Text>
                <Text className="text-caption text-fg-muted">
                  {shapes ? `${shapes} ${shapes === 1 ? 'elemento' : 'elementos'} · ` : ''}abra no desktop para ver as ligações
                </Text>
              </View>
            </View>
            {canvasBlocks.length > 0 ? (
              <View className="gap-2">
                {canvasBlocks.map((b, i) => (
                  <View
                    key={i}
                    className={cn(
                      'rounded-lg px-3 py-2',
                      b.kind === 'frame' ? 'bg-transparent px-0' : b.kind === 'note' ? 'bg-warning-light' : 'bg-bg-subtle'
                    )}
                  >
                    <Text className={b.kind === 'frame' ? 'text-heading-sm' : 'text-body-sm'}>{b.text}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="text-body-sm text-fg-muted">O quadro só tem desenhos, sem texto para mostrar aqui.</Text>
            )}
          </View>
        )}

        {!ahead && theory.markdown_content ? <Markdown source={theory.markdown_content} /> : null}

        <View className="flex-row items-center gap-6 border-y border-border-subtle py-2">
          <LikeButton
            liked={theory.user_like}
            count={theory.likes_count ?? 0}
            disabled={!userId}
            onPress={() =>
              userId &&
              like.mutate(
                { target: 'theory', id: theory.id, userId, liked: theory.user_like },
                { onError: (e) => toast({ type: 'error', title: 'Não deu para curtir', description: e.message }) }
              )
            }
          />
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="chatbubble-outline" size={18} color={colors['fg-muted']} />
            <Text className="text-body-sm text-fg-muted">{theory.comments_count ?? 0}</Text>
          </View>
        </View>

        {ahead ? (
          <Text className="text-body-sm text-fg-muted">Os comentários aparecem junto com a teoria.</Text>
        ) : (
          <Comments parent={{ kind: 'theory', id: theory.id }} parentOwnerId={theory.user_id} currentUserId={userId} />
        )}
      </ScrollView>

      <ActionSheet
        visible={menu}
        onClose={() => setMenu(false)}
        options={[
          { label: 'Editar', onPress: () => router.push(`/theory/editor?id=${theory.id}` as Href) },
          { label: 'Excluir', onPress: confirmDelete, destructive: true },
        ]}
      />
    </KeyboardAvoidingView>
  );
}
