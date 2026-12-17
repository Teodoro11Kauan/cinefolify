import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  useDeleteReview,
  useDeleteTheory,
  useSpoilerCheck,
  useSpoilerReveal,
  useToggleLike,
  type FeedItem,
  type ProfileSummary,
  type ReviewWithUser,
  type TheoryWithUser,
  type UserReview,
  type UserTheory,
} from '@cinefolify/core/hooks';
import { cn, episodeLabel, formatRelativeTime, markdownExcerpt, titleRouteId } from '@cinefolify/core/utils';
import { ActionSheet, Avatar, RatingStars, Text, useThemeColors, useToast } from '@cinefolify/ui';
import { CommentCount, IconButton, LikeButton, VisibilityTag } from './bits';
import { SpoilerGate } from './Markdown';
import { Poster } from './Poster';
import { shareContent } from '../lib/native';
import { displayName } from '../lib/session';

export interface CardModel {
  kind: 'review' | 'theory';
  id: string;
  userId: string;
  author: ProfileSummary | null;
  createdAt: string | null;
  edited: boolean;
  titleId: number;
  titleType: 'movie' | 'tv' | null;
  title: { name: string; type: 'movie' | 'tv'; tmdbId: number; posterPath: string | null } | null;
  rating: number | null;
  body: string | null;
  name: string | null;
  theoryType: 'canvas' | 'markdown' | null;
  spoilers: boolean;
  visibility: 'public' | 'followers' | 'private' | null;
  season: number | null;
  episode: number | null;
  likes: number;
  comments: number;
  liked: boolean;
}

type TitleLike = { title?: string | null; type?: 'movie' | 'tv' | null; tmdb_id?: number | null; poster_path?: string | null } | null | undefined;

function titleRef(t: TitleLike): CardModel['title'] {
  if (!t?.tmdb_id || !t.type) return null;
  return { name: t.title ?? '', type: t.type, tmdbId: t.tmdb_id, posterPath: t.poster_path ?? null };
}

/** `titleType`: para listas que não trazem o título junto (página do título). */
export function fromReview(r: ReviewWithUser | (UserReview & { user?: ProfileSummary | null; user_like?: boolean }), titleType?: 'movie' | 'tv'): CardModel {
  const anyR = r as ReviewWithUser & { titles?: TitleLike; edited_at?: string | null };
  return {
    kind: 'review',
    id: r.id,
    userId: r.user_id,
    author: anyR.user ?? null,
    createdAt: r.created_at,
    edited: !!anyR.edited_at,
    titleId: r.title_id,
    titleType: titleType ?? anyR.titles?.type ?? null,
    title: titleRef(anyR.titles),
    rating: r.rating_overall != null ? Number(r.rating_overall) : null,
    body: r.content,
    name: null,
    theoryType: null,
    spoilers: !!r.spoilers,
    visibility: r.visibility ?? 'public',
    season: r.season_number,
    episode: r.episode_number,
    likes: r.likes_count ?? 0,
    comments: r.comments_count ?? 0,
    liked: !!anyR.user_like,
  };
}

export function fromTheory(t: TheoryWithUser | (UserTheory & { user?: ProfileSummary | null; user_like?: boolean }), titleType?: 'movie' | 'tv'): CardModel {
  const anyT = t as TheoryWithUser & { titles?: TitleLike };
  return {
    kind: 'theory',
    id: t.id,
    userId: t.user_id,
    author: anyT.user ?? null,
    createdAt: t.created_at,
    edited: !!t.edited_at,
    titleId: t.title_id,
    titleType: titleType ?? anyT.titles?.type ?? null,
    title: titleRef(anyT.titles),
    rating: null,
    body: t.markdown_content,
    name: t.name,
    theoryType: t.type,
    spoilers: false,
    visibility: t.visibility ?? 'public',
    season: t.season_number,
    episode: t.episode_number,
    likes: t.likes_count ?? 0,
    comments: t.comments_count ?? 0,
    liked: !!anyT.user_like,
  };
}

export function fromFeed(f: FeedItem): CardModel {
  return {
    kind: f.type,
    id: f.id,
    userId: f.user_id,
    author: f.user,
    createdAt: f.created_at,
    edited: false,
    titleId: f.title_id,
    titleType: f.titles?.type ?? null,
    title: titleRef(f.titles),
    rating: f.rating_overall != null ? Number(f.rating_overall) : null,
    body: f.type === 'review' ? f.content : f.markdown_content,
    name: f.name,
    theoryType: f.theory_type,
    spoilers: !!f.spoilers,
    visibility: f.visibility,
    season: f.season_number,
    episode: f.episode_number,
    likes: f.likes_count ?? 0,
    comments: f.comments_count ?? 0,
    liked: !!f.user_like,
  };
}

/**
 * Card de review/teoria. Reviews e teorias têm leituras diferentes: a review
 * abre com a nota; a teoria leva uma faixa azul-pacífico e o nome em destaque.
 */
export function ContentCard({
  item,
  currentUserId,
  showTitle = false,
  className,
}: {
  item: CardModel;
  currentUserId: string | null;
  showTitle?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const colors = useThemeColors();
  const { toast } = useToast();
  const like = useToggleLike();
  const deleteReview = useDeleteReview();
  const deleteTheory = useDeleteTheory();
  const [menu, setMenu] = useState(false);
  const [revealed, reveal] = useSpoilerReveal(item.id);
  const checkSpoiler = useSpoilerCheck(currentUserId);

  const mine = !!currentUserId && item.userId === currentUserId;
  const author = mine ? 'Você' : displayName(item.author);
  const spoiler = checkSpoiler({ kind: item.kind, titleId: item.titleId, titleType: item.titleType, season: item.season, episode: item.episode, isOwner: mine });
  // À frente do progresso: some também o nome da teoria e o compartilhar
  const ahead = spoiler.hidden && !revealed;
  const hideBody = ahead || (item.spoilers && !revealed && !mine);
  const href = (item.kind === 'review' ? `/review/${item.id}` : `/theory/${item.id}`) as Href;
  const excerpt = markdownExcerpt(item.body, 280);

  const open = () => router.push(href);
  const toggleLike = () => {
    if (!currentUserId) return;
    like.mutate(
      { target: item.kind, id: item.id, userId: currentUserId, liked: item.liked },
      { onError: (e) => toast({ type: 'error', title: 'Não deu para curtir', description: e.message }) }
    );
  };
  const share = () =>
    item.title &&
    shareContent({
      kind: item.kind,
      titleName: item.title.name,
      type: item.title.type,
      tmdbId: item.title.tmdbId,
      author: item.author?.username,
      rating: item.rating,
      body: item.body,
      name: item.name,
      season: item.season,
      episode: item.episode,
    });

  const confirmDelete = () =>
    Alert.alert(item.kind === 'review' ? 'Excluir review?' : 'Excluir teoria?', 'Some do título e do feed. Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          const opts = {
            onSuccess: () => toast({ type: 'success' as const, title: item.kind === 'review' ? 'Review excluída' : 'Teoria excluída' }),
            onError: (e: Error) => toast({ type: 'error' as const, title: 'Não deu para excluir', description: e.message }),
          };
          if (item.kind === 'review') deleteReview.mutate(item.id, opts);
          else deleteTheory.mutate(item.id, opts);
        },
      },
    ]);

  const menuOptions = [
    ...(item.title && !ahead ? [{ label: 'Compartilhar', onPress: share }] : []),
    ...(mine
      ? [
          {
            label: 'Editar',
            onPress: () =>
              router.push(
                (item.kind === 'review' ? `/review/editor?id=${item.id}` : `/theory/editor?id=${item.id}`) as Href
              ),
          },
          { label: 'Excluir', onPress: confirmDelete, destructive: true },
        ]
      : []),
  ];

  const isTheory = item.kind === 'theory';

  return (
    <View className={cn('overflow-hidden rounded-2xl border border-border bg-bg-elevated', className)}>
      {isTheory && <View className="absolute bottom-0 left-0 top-0 w-1 bg-secondary" />}
      <Pressable onPress={open} className="gap-3 p-4 active:opacity-90" accessibilityRole="button" accessibilityHint="Abre com os comentários">
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => item.author?.username && router.push(`/u/${item.author.username}` as Href)}
            hitSlop={6}
            accessibilityRole="link"
            accessibilityLabel={`Perfil de ${author}`}
          >
            <Avatar source={item.author?.avatar_url ? { uri: item.author.avatar_url } : undefined} fallback={author} size="sm" />
          </Pressable>
          <View className="flex-1">
            <Text className="text-body-sm font-semibold" numberOfLines={1}>
              {author}
              <Text className="text-body-sm text-fg-muted">{isTheory ? ' lançou uma teoria' : ' escreveu'}</Text>
            </Text>
            <View className="flex-row flex-wrap items-center gap-x-2">
              <Text className="text-caption text-fg-muted">
                {item.createdAt ? formatRelativeTime(item.createdAt) : ''}
                {item.season ? ` · ${isTheory ? 'até ' : ''}${episodeLabel(item.season, item.episode)}` : ''}
                {item.edited ? ' · editada' : ''}
              </Text>
              <VisibilityTag visibility={item.visibility} />
            </View>
          </View>
          {menuOptions.length > 0 && <IconButton icon="ellipsis-horizontal" label="Mais opções" size={20} onPress={() => setMenu(true)} />}
        </View>

        {showTitle && item.title && (
          <Pressable
            onPress={() => router.push(`/title/${titleRouteId(item.title!.type, item.title!.tmdbId)}` as Href)}
            className="flex-row items-center gap-3 rounded-xl bg-bg-subtle p-2 active:opacity-70"
            accessibilityRole="link"
            accessibilityLabel={`Abrir ${item.title.name}`}
          >
            <Poster path={item.title.posterPath} title={item.title.name} size="xs" rounded="rounded-md" />
            <View className="flex-1">
              <Text className="text-body-sm font-semibold" numberOfLines={1}>
                {item.title.name}
              </Text>
              <Text className="text-caption text-fg-muted">{item.title.type === 'movie' ? 'Filme' : 'Série'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors['fg-subtle']} />
          </Pressable>
        )}

        {isTheory && ahead ? (
          <SpoilerGate hidden message={spoiler.message} onReveal={reveal} />
        ) : isTheory ? (
          <View className="gap-1.5">
            <Text className="text-heading-sm">{item.name}</Text>
            {item.theoryType === 'canvas' && !excerpt ? (
              <View className="flex-row items-center gap-1.5">
                <Ionicons name="easel-outline" size={14} color={colors['secondary-text']} />
                <Text className="text-caption text-secondary-text">Quadro visual · abre completo no desktop</Text>
              </View>
            ) : (
              <Text className="text-body-sm text-fg-muted" numberOfLines={5}>
                {excerpt}
              </Text>
            )}
          </View>
        ) : (
          <View className="gap-2">
            {item.rating != null && <RatingStars rating={item.rating} size={15} showValue />}
            {hideBody ? (
              <SpoilerGate hidden message={spoiler.message} onReveal={reveal} />
            ) : excerpt ? (
              <Text className="text-body-md" numberOfLines={7}>
                {excerpt}
              </Text>
            ) : null}
          </View>
        )}
      </Pressable>

      <View className="flex-row items-center gap-5 border-t border-border-subtle px-4 py-1.5">
        <LikeButton liked={item.liked} count={item.likes} onPress={toggleLike} disabled={!currentUserId} />
        <CommentCount count={item.comments} onPress={open} />
        {item.title && !ahead && (
          <Pressable onPress={share} hitSlop={10} className="ml-auto min-h-[36px] justify-center active:opacity-60" accessibilityRole="button" accessibilityLabel="Compartilhar">
            <Ionicons name="share-outline" size={19} color={colors['fg-muted']} />
          </Pressable>
        )}
      </View>

      <ActionSheet visible={menu} onClose={() => setMenu(false)} options={menuOptions} />
    </View>
  );
}
