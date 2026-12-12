import { useState, type ReactNode } from 'react';
import { Alert, Image, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { tmdb } from '@cinefolify/api/tmdb-client';
import {
  getTitleName,
  useAddToList,
  useCreateReview,
  useCreateTheory,
  useDeleteReview,
  useLikeReview,
  useReviews,
  useSetEpisodesWatched,
  useTheories,
  useTitle,
  useTMDBMovieDetails,
  useTMDBSeasonDetails,
  useTMDBTVDetails,
  useUserTitle,
  type ReviewWithUser,
  type TheoryWithUser,
} from '@cinefolify/core/hooks';
import {
  cn,
  countWatched,
  formatDate,
  formatRelativeTime,
  isEpisodeWatched,
  nextEpisode,
  parseProgress,
  watchedInSeason,
  type WatchProgress,
} from '@cinefolify/core/utils';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Modal,
  RatingStars,
  ReviewModal,
  Segmented,
  Skeleton,
  Text,
  TheoryModal,
  useThemeColors,
  useToast,
  type ReviewFormData,
  type TheoryFormData,
} from '@cinefolify/ui';

const GENRE_MAP: Record<number, string> = {
  28: 'Ação', 12: 'Aventura', 16: 'Animação', 35: 'Comédia', 80: 'Crime',
  99: 'Documentário', 18: 'Drama', 10751: 'Família', 14: 'Fantasia', 36: 'História',
  27: 'Terror', 10402: 'Música', 9648: 'Mistério', 10749: 'Romance', 878: 'Ficção científica',
  10770: 'Filme de TV', 53: 'Suspense', 10752: 'Guerra', 37: 'Faroeste',
};

type Status = 'watched' | 'watching' | 'interested';
const STATUS: Record<Status, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  interested: { label: 'Quero ver', icon: 'bookmark-outline' },
  watching: { label: 'Assistindo', icon: 'play-circle-outline' },
  watched: { label: 'Assistido', icon: 'checkmark-circle-outline' },
};

interface Season {
  season_number: number;
  episode_count: number;
  name?: string;
  air_date?: string | null;
  poster_path?: string | null;
}

type Tab = 'episodes' | 'reviews' | 'theories' | 'details';

export default function TitleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const colors = useThemeColors();

  // Formato do id: "movie-123" | "tv-456" | "123" (legado, assume filme)
  const rawId = id || '';
  const [prefix, rest] = rawId.includes('-') ? rawId.split('-') : ['movie', rawId];
  const mediaType: 'movie' | 'tv' = prefix === 'tv' ? 'tv' : 'movie';
  const isMovie = mediaType === 'movie';
  // tmdbId vem da rota; dbId é o id interno em `titles`
  const tmdbId = parseInt(rest || '0', 10) || 0;

  const [tab, setTab] = useState<Tab>(isMovie ? 'reviews' : 'episodes');
  const [statusOpen, setStatusOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [theoryOpen, setTheoryOpen] = useState(false);

  const { data: title, isLoading, error, refetch } = useTitle(mediaType, tmdbId || null);
  const dbId = title?.id ?? null;
  const { data: userTitle } = useUserTitle(user?.id ?? null, dbId);
  const { data: reviews, isLoading: reviewsLoading } = useReviews(dbId, { currentUserId: user?.id ?? null });
  const { data: theories, isLoading: theoriesLoading } = useTheories(dbId);
  const movieDetails = useTMDBMovieDetails(isMovie ? tmdbId || null : null);
  const tvDetails = useTMDBTVDetails(!isMovie ? tmdbId || null : null);
  const details = isMovie ? movieDetails.data : tvDetails.data;

  const addToList = useAddToList();
  const createReview = useCreateReview();
  const createTheory = useCreateTheory();

  /** Ações que gravam algo exigem login e o título salvo em `titles`. */
  const ready = (): boolean => {
    if (!user) {
      Alert.alert('Entre para continuar', 'Você precisa de uma conta para salvar listas, reviews e teorias.', [
        { text: 'Agora não', style: 'cancel' },
        { text: 'Entrar', onPress: () => router.push('/(auth)/login' as Href) },
      ]);
      return false;
    }
    if (!dbId) {
      Alert.alert('Não deu para salvar', 'O título ainda não foi carregado. Tente de novo em instantes.');
      refetch();
      return false;
    }
    return true;
  };

  if (isLoading) return <TitleSkeleton />;
  if (error || !title) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-bg p-6">
        <Text className="text-center text-heading-md">Não encontramos este título</Text>
        <Button variant="secondary" onPress={() => router.back()}>Voltar</Button>
      </View>
    );
  }

  const name = getTitleName(title);
  const seasons = ((Array.isArray(title.seasons) ? title.seasons : tvDetails.data?.seasons ?? []) as unknown as Season[]).filter(
    (s) => s.season_number > 0 && s.episode_count > 0
  );
  const totalEpisodes = seasons.reduce((n, s) => n + s.episode_count, 0) || title.number_of_episodes || null;
  const progress = parseProgress(userTitle?.progress);

  const setStatus = async (status: Status) => {
    setStatusOpen(false);
    if (!ready()) return;
    try {
      await addToList.mutateAsync({ user_id: user!.id, title_id: dbId!, status });
      toast({ type: 'success', title: `${STATUS[status].label}: salvo na sua lista` });
    } catch (e: any) {
      toast({ type: 'error', title: 'Não deu para salvar', description: e?.message });
    }
  };

  const submitReview = async (data: ReviewFormData) => {
    if (!ready()) return;
    await createReview.mutateAsync({ ...data, user_id: user!.id, title_id: dbId! });
    setReviewOpen(false);
    setTab('reviews');
    toast({ type: 'success', title: 'Review publicada' });
  };

  const submitTheory = async (data: TheoryFormData) => {
    if (!ready()) return;
    await createTheory.mutateAsync({ ...data, user_id: user!.id, title_id: dbId! });
    setTheoryOpen(false);
    setTab('theories');
    toast({ type: 'success', title: 'Teoria salva' });
  };

  const tabs: { value: Tab; label: string }[] = [
    ...(!isMovie && seasons.length ? [{ value: 'episodes' as const, label: 'Episódios' }] : []),
    { value: 'reviews', label: `Reviews${reviews?.length ? ` · ${reviews.length}` : ''}` },
    { value: 'theories', label: `Teorias${theories?.length ? ` · ${theories.length}` : ''}` },
    { value: 'details', label: 'Detalhes' },
  ];

  return (
    <View className="flex-1 bg-bg">
      <ScrollView contentContainerClassName="pb-28" showsVerticalScrollIndicator={false}>
        <Hero
          name={name}
          isMovie={isMovie}
          backdrop={title.backdrop_path ? tmdb.getBackdropUrl(title.backdrop_path, 'w1280') : null}
          poster={title.poster_path ? tmdb.getImageUrl(title.poster_path, 'w342') : null}
          year={(title.release_date || title.first_air_date || '').slice(0, 4) || null}
          minutes={isMovie ? movieDetails.data?.runtime ?? null : title.episode_run_time?.[0] ?? null}
          vote={title.vote_average}
          genres={((Array.isArray(title.genres) ? title.genres : details?.genres ?? []) as { id: number; name: string }[])
            .map((g) => GENRE_MAP[g.id] || g.name)
            .join(' · ')}
          onBack={() => router.back()}
        />

        <View className="gap-6 px-4 pt-5">
          <Text className="text-body-md text-fg-muted" numberOfLines={5}>
            {title.overview || details?.overview || 'Sem sinopse.'}
          </Text>

          <View className="flex-row gap-2">
            <Button
              className="flex-1"
              variant={userTitle ? 'secondary' : 'primary'}
              onPress={() => (user ? setStatusOpen(true) : ready())}
              icon={<StatusIcon status={userTitle?.status as Status | undefined} />}
            >
              {userTitle ? STATUS[userTitle.status as Status].label : 'Minha lista'}
            </Button>
            <Button variant="outline" onPress={() => ready() && setReviewOpen(true)}>Review</Button>
            <Button variant="outline" onPress={() => ready() && setTheoryOpen(true)}>Teoria</Button>
          </View>

          {!isMovie && seasons.length > 0 && totalEpisodes ? (
            <ProgressCard
              progress={progress}
              total={totalEpisodes}
              seasons={seasons}
              userId={user?.id ?? null}
              titleId={dbId}
              ready={ready}
            />
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            <Segmented value={tab} onChange={setTab} options={tabs} className="min-w-full" accessibilityLabel="Seções do título" />
          </ScrollView>

          {tab === 'episodes' && (
            <View className="gap-3">
              {seasons.map((s) => (
                <SeasonRow
                  key={s.season_number}
                  season={s}
                  tvId={tmdbId}
                  progress={progress}
                  userId={user?.id ?? null}
                  titleId={dbId}
                  totalEpisodes={totalEpisodes}
                  ready={ready}
                />
              ))}
            </View>
          )}
          {tab === 'reviews' && (
            <ReviewsList reviews={reviews} loading={reviewsLoading} userId={user?.id ?? null} onWrite={() => ready() && setReviewOpen(true)} />
          )}
          {tab === 'theories' && <TheoriesList theories={theories} loading={theoriesLoading} onWrite={() => ready() && setTheoryOpen(true)} />}
          {tab === 'details' && <Details title={title} details={details} />}
        </View>
      </ScrollView>

      <Modal visible={statusOpen} onClose={() => setStatusOpen(false)} title="Na sua lista" description={name}>
        <View className="gap-2">
          {(Object.keys(STATUS) as Status[]).map((s) => {
            const active = userTitle?.status === s;
            return (
              <Pressable
                key={s}
                onPress={() => setStatus(s)}
                className={cn('flex-row items-center gap-3 rounded-xl border px-4 py-3.5 active:opacity-70', active ? 'border-accent bg-accent-light' : 'border-border bg-bg-elevated')}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <StatusIcon status={s} />
                <Text className={cn('flex-1 text-body-md', active && 'font-semibold')}>{STATUS[s].label}</Text>
                {active && <Ionicons name="checkmark" size={20} color={colors['accent-text']} />}
              </Pressable>
            );
          })}
        </View>
      </Modal>

      {reviewOpen && (
        <ReviewModal visible onClose={() => setReviewOpen(false)} onSubmit={submitReview} titleName={name} seasons={isMovie ? [] : seasons} />
      )}
      {theoryOpen && <TheoryModal visible onClose={() => setTheoryOpen(false)} onSubmit={submitTheory} titleName={name} />}
    </View>
  );
}

function StatusIcon({ status }: { status?: Status }) {
  const colors = useThemeColors();
  return (
    <Ionicons
      name={status ? STATUS[status].icon : 'add'}
      size={18}
      color={status ? colors['secondary-text'] : colors['accent-foreground']}
    />
  );
}

// ---------------------------------------------------------------------------
// Cabeçalho
// ---------------------------------------------------------------------------

function Hero(props: {
  name: string;
  isMovie: boolean;
  backdrop: string | null;
  poster: string | null;
  year: string | null;
  minutes: number | null;
  vote: number | null;
  genres: string;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const runtime = props.minutes ? `${Math.floor(props.minutes / 60) ? `${Math.floor(props.minutes / 60)}h ` : ''}${props.minutes % 60}min` : null;
  return (
    <View className="h-[340px] justify-end bg-[#373F51]">
      {props.backdrop && <Image source={{ uri: props.backdrop }} className="absolute inset-0" resizeMode="cover" accessibilityIgnoresInvertColors />}
      {/* Véu Carbon: garante contraste do texto claro sobre qualquer imagem */}
      <View className="absolute inset-0 bg-[#1B1B1E]/60" />
      <Pressable
        onPress={props.onBack}
        hitSlop={8}
        className="absolute left-4 h-10 w-10 items-center justify-center rounded-full bg-[#1B1B1E]/50 active:opacity-70"
        style={{ top: insets.top + 8 }}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
      >
        <Ionicons name="chevron-back" size={24} color="#F9FBF2" />
      </Pressable>
      <View className="flex-row items-end gap-4 px-4 pb-5">
        {props.poster && (
          <Image source={{ uri: props.poster }} className="h-[150px] w-[100px] rounded-xl border border-white/20" accessibilityIgnoresInvertColors />
        )}
        <View className="flex-1 gap-1.5">
          <View className="self-start rounded-md bg-[#F4743B] px-2 py-0.5">
            <Text className="text-caption font-semibold text-[#1B1B1E]">{props.isMovie ? 'Filme' : 'Série'}</Text>
          </View>
          <Text className="text-display-sm text-[#F9FBF2]" numberOfLines={3}>
            {props.name}
          </Text>
          <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
            {props.year && <Text className="text-body-sm text-[#F9FBF2]/80">{props.year}</Text>}
            {runtime && <Text className="text-body-sm text-[#F9FBF2]/80">{runtime}</Text>}
            {props.vote ? (
              <View className="flex-row items-center gap-1">
                <Ionicons name="star" size={14} color="#E8A33D" />
                <Text className="text-body-sm font-semibold text-[#F9FBF2]">{props.vote.toFixed(1)}</Text>
              </View>
            ) : null}
          </View>
          {props.genres ? (
            <Text className="text-caption text-[#F9FBF2]/70" numberOfLines={1}>
              {props.genres}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Progresso de episódios
// ---------------------------------------------------------------------------

interface ProgressDeps {
  userId: string | null;
  titleId: number | null;
  ready: () => boolean;
}

function useToggleEpisodes({ userId, titleId, ready }: ProgressDeps, totalEpisodes: number | null) {
  const mutation = useSetEpisodesWatched();
  const { toast } = useToast();
  return (season: number, episodes: number[], watched: boolean) => {
    if (!ready()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    mutation.mutate(
      { userId: userId!, titleId: titleId!, season, episodes, watched, totalEpisodes },
      { onError: (e) => toast({ type: 'error', title: 'Não deu para salvar o progresso', description: e.message }) }
    );
  };
}

function ProgressCard({ progress, total, seasons, ...deps }: { progress: WatchProgress; total: number; seasons: Season[] } & ProgressDeps) {
  const colors = useThemeColors();
  const toggle = useToggleEpisodes(deps, total);
  const watched = Math.min(countWatched(progress), total);
  const pct = Math.round((watched / total) * 100);
  const next = nextEpisode(progress, seasons);
  const done = watched >= total;
  return (
    <Card className="gap-3">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-heading-sm">Seu progresso</Text>
        <Text className="text-body-sm text-fg-muted">
          {watched} de {total} episódios
        </Text>
      </View>
      <View
        className="h-2 overflow-hidden rounded-full bg-bg-subtle"
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: total, now: watched, text: `${pct}%` }}
      >
        <View className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </View>
      {done ? (
        <Text className="text-body-sm font-medium text-success">Série concluída. Que tal escrever uma review?</Text>
      ) : next ? (
        <Button variant="secondary" size="sm" onPress={() => toggle(next.season, [next.episode], true)} icon={<Ionicons name="checkmark" size={16} color={colors['secondary-text']} />}>
          {`Marcar T${next.season}E${next.episode} como visto`}
        </Button>
      ) : null}
    </Card>
  );
}

function SeasonRow({
  season,
  tvId,
  progress,
  totalEpisodes,
  ...deps
}: { season: Season; tvId: number; progress: WatchProgress; totalEpisodes: number | null } & ProgressDeps) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  const toggle = useToggleEpisodes(deps, totalEpisodes);
  const { data, isLoading } = useTMDBSeasonDetails(open ? tvId : null, open ? season.season_number : null);
  const seen = watchedInSeason(progress, season.season_number);
  const complete = seen >= season.episode_count;
  const today = new Date().toISOString().slice(0, 10);
  const aired = (data?.episodes ?? []).filter((e) => !e.air_date || e.air_date <= today).map((e) => e.episode_number);

  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-bg-elevated">
      <Pressable
        onPress={() => setOpen((o) => !o)}
        className="flex-row items-center gap-3 p-4 active:opacity-70"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Temporada ${season.season_number}, ${seen} de ${season.episode_count} vistos`}
      >
        <View className={cn('h-10 w-10 items-center justify-center rounded-full', complete ? 'bg-success-light' : 'bg-bg-subtle')}>
          {complete ? <Ionicons name="checkmark" size={20} color={colors.success} /> : <Text className="text-body-sm font-semibold">{season.season_number}</Text>}
        </View>
        <View className="flex-1">
          <Text className="text-body-md font-semibold">Temporada {season.season_number}</Text>
          <Text className="text-caption text-fg-muted">
            {seen} de {season.episode_count} vistos{season.air_date ? ` · ${season.air_date.slice(0, 4)}` : ''}
          </Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors['fg-muted']} />
      </Pressable>

      {open && (
        <Animated.View entering={FadeIn.duration(180)} className="border-t border-border">
          {isLoading ? (
            <View className="gap-3 p-4">
              <Skeleton height={44} />
              <Skeleton height={44} />
              <Skeleton height={44} />
            </View>
          ) : (
            <>
              {aired.length > 0 && (
                <Pressable
                  onPress={() => toggle(season.season_number, aired, !complete)}
                  className="flex-row items-center justify-end px-4 pt-3 active:opacity-60"
                  accessibilityRole="button"
                >
                  <Text className="text-body-sm font-semibold text-accent-text">{complete ? 'Desmarcar temporada' : 'Marcar temporada inteira'}</Text>
                </Pressable>
              )}
              {(data?.episodes ?? []).map((ep) => {
                const watched = isEpisodeWatched(progress, season.season_number, ep.episode_number);
                const future = !!ep.air_date && ep.air_date > today;
                return (
                  <Pressable
                    key={ep.id}
                    disabled={future}
                    onPress={() => toggle(season.season_number, [ep.episode_number], !watched)}
                    className={cn('flex-row items-center gap-3 px-4 py-3 active:bg-bg-subtle', future && 'opacity-50')}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: watched, disabled: future }}
                    accessibilityLabel={`Episódio ${ep.episode_number}, ${ep.name}`}
                  >
                    <Text className="w-7 text-body-sm text-fg-subtle">{ep.episode_number}</Text>
                    <View className="flex-1">
                      <Text className={cn('text-body-sm', watched ? 'text-fg-muted' : 'font-medium')} numberOfLines={1}>
                        {ep.name}
                      </Text>
                      <Text className="text-caption text-fg-subtle">
                        {future ? `Estreia ${formatDate(ep.air_date!)}` : [ep.air_date && formatDate(ep.air_date), ep.runtime && `${ep.runtime}min`].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                    <Ionicons
                      name={watched ? 'checkmark-circle' : 'ellipse-outline'}
                      size={26}
                      color={watched ? colors.success : colors['border-strong']}
                    />
                  </Pressable>
                );
              })}
            </>
          )}
        </Animated.View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Reviews e teorias
// ---------------------------------------------------------------------------

function EmptyState({ icon, title, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; action?: ReactNode }) {
  const colors = useThemeColors();
  return (
    <View className="items-center gap-3 py-10">
      <Ionicons name={icon} size={40} color={colors['fg-subtle']} />
      <Text className="text-center text-body-md text-fg-muted">{title}</Text>
      {action}
    </View>
  );
}

function ReviewsList({ reviews, loading, userId, onWrite }: { reviews?: ReviewWithUser[]; loading: boolean; userId: string | null; onWrite: () => void }) {
  if (loading) {
    return (
      <View className="gap-3">
        <Skeleton height={120} />
        <Skeleton height={120} />
      </View>
    );
  }
  if (!reviews?.length) {
    return <EmptyState icon="chatbubble-ellipses-outline" title="Ninguém escreveu sobre este título ainda." action={<Button size="sm" onPress={onWrite}>Escrever a primeira</Button>} />;
  }
  return (
    <View className="gap-3">
      {reviews.map((r) => (
        <ReviewCard key={r.id} review={r} userId={userId} />
      ))}
    </View>
  );
}

function ReviewCard({ review, userId }: { review: ReviewWithUser; userId: string | null }) {
  const colors = useThemeColors();
  const { toast } = useToast();
  const like = useLikeReview();
  const remove = useDeleteReview();
  const [revealed, setRevealed] = useState(false);
  const mine = !!userId && review.user_id === userId;
  const author = review.user?.display_name || review.user?.username || 'Alguém';
  const hidden = !!review.spoilers && !revealed && !mine;

  const confirmDelete = () =>
    Alert.alert('Excluir review?', 'Ela some do título e do feed. Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () =>
          remove.mutate(review.id, {
            onSuccess: () => toast({ type: 'success', title: 'Review excluída' }),
            onError: (e) => toast({ type: 'error', title: 'Não deu para excluir', description: e.message }),
          }),
      },
    ]);

  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-3">
        <Avatar source={review.user?.avatar_url ? { uri: review.user.avatar_url } : undefined} fallback={author} size="sm" />
        <View className="flex-1">
          <Text className="text-body-sm font-semibold">{mine ? 'Você' : author}</Text>
          <Text className="text-caption text-fg-muted">
            {review.created_at ? formatRelativeTime(review.created_at) : ''}
            {review.season_number && review.episode_number ? ` · T${review.season_number}E${review.episode_number}` : ''}
          </Text>
        </View>
        <RatingStars rating={review.rating_overall} size={14} showValue />
      </View>

      {hidden ? (
        <Pressable onPress={() => setRevealed(true)} className="rounded-xl bg-bg-subtle px-4 py-3 active:opacity-70" accessibilityRole="button">
          <Text className="text-body-sm font-medium">Tem spoiler. Toque para ler.</Text>
        </Pressable>
      ) : (
        <>
          {review.spoilers && <Badge variant="warning">Spoiler</Badge>}
          <Text className="text-body-md">{review.content}</Text>
        </>
      )}

      <View className="flex-row items-center gap-5 border-t border-border pt-3">
        <Pressable
          onPress={() => (userId ? like.mutate({ reviewId: review.id, userId }) : null)}
          disabled={!userId}
          hitSlop={8}
          className="flex-row items-center gap-1.5 active:opacity-60"
          accessibilityRole="button"
          accessibilityState={{ selected: review.user_like }}
          accessibilityLabel={review.user_like ? 'Descurtir' : 'Curtir'}
        >
          <Ionicons name={review.user_like ? 'heart' : 'heart-outline'} size={20} color={review.user_like ? colors.accent : colors['fg-muted']} />
          <Text className="text-body-sm text-fg-muted">{review.likes_count ?? 0}</Text>
        </Pressable>
        <View className="flex-row items-center gap-1.5">
          <Ionicons name="chatbubble-outline" size={18} color={colors['fg-muted']} />
          <Text className="text-body-sm text-fg-muted">{review.comments_count ?? 0}</Text>
        </View>
        {review.visibility && review.visibility !== 'public' && (
          <Text className="text-caption text-fg-subtle">{review.visibility === 'private' ? 'Só você vê' : 'Seguidores'}</Text>
        )}
        {mine && (
          <Pressable onPress={confirmDelete} hitSlop={8} className="ml-auto active:opacity-60" accessibilityRole="button" accessibilityLabel="Excluir review">
            <Ionicons name="trash-outline" size={19} color={colors['fg-muted']} />
          </Pressable>
        )}
      </View>
    </Card>
  );
}

function TheoriesList({ theories, loading, onWrite }: { theories?: TheoryWithUser[]; loading: boolean; onWrite: () => void }) {
  if (loading) return <Skeleton height={96} />;
  if (!theories?.length) {
    return <EmptyState icon="bulb-outline" title="Nenhuma teoria por aqui. Viu alguma pista?" action={<Button size="sm" onPress={onWrite}>Escrever teoria</Button>} />;
  }
  return (
    <View className="gap-3">
      {theories.map((t) => (
        <Card key={t.id} className="gap-2">
          <View className="flex-row items-start gap-3">
            <Text className="flex-1 text-body-md font-semibold">{t.name}</Text>
            {t.is_private && <Badge variant="outline">Privada</Badge>}
          </View>
          {t.markdown_content ? (
            <Text className="text-body-sm text-fg-muted" numberOfLines={4}>
              {t.markdown_content}
            </Text>
          ) : t.type === 'canvas' ? (
            <Text className="text-body-sm text-fg-muted">Teoria em canvas (abre no desktop)</Text>
          ) : null}
          <Text className="text-caption text-fg-subtle">
            {(t.user?.display_name || t.user?.username || 'Alguém') + (t.created_at ? ` · ${formatRelativeTime(t.created_at)}` : '')}
          </Text>
        </Card>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Detalhes
// ---------------------------------------------------------------------------

function Details({ title, details }: { title: any; details: any }) {
  const release = title.release_date || title.first_air_date;
  const rows: [string, string | number | null | undefined][] = [
    ['Lançamento', release ? formatDate(release) : null],
    ['Idioma original', title.original_language?.toUpperCase()],
    ['Temporadas', title.number_of_seasons],
    ['Episódios', title.number_of_episodes],
    ['Emissoras', details?.networks?.map((n: any) => n.name).join(', ')],
    ['Orçamento', details?.budget ? `US$ ${(details.budget / 1e6).toFixed(0)} mi` : null],
    ['Bilheteria', details?.revenue ? `US$ ${(details.revenue / 1e6).toFixed(0)} mi` : null],
  ];
  const cast: any[] = details?.credits?.cast?.slice(0, 12) ?? [];
  return (
    <View className="gap-6">
      <View className="flex-row flex-wrap gap-y-4">
        {rows
          .filter(([, v]) => v !== null && v !== undefined && v !== '')
          .map(([label, value]) => (
            <View key={label} className="w-1/2 pr-3">
              <Text className="text-caption text-fg-muted">{label}</Text>
              <Text className="text-body-sm font-medium">{String(value)}</Text>
            </View>
          ))}
      </View>
      {cast.length > 0 && (
        <View className="gap-3">
          <Text className="text-heading-sm">Elenco</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
            {cast.map((c) => (
              <View key={c.id} className="w-20 items-center gap-1">
                <Avatar source={c.profile_path ? { uri: tmdb.getProfileUrl(c.profile_path, 'w185')! } : undefined} fallback={c.name} size="xl" />
                <Text className="text-center text-caption font-medium" numberOfLines={2}>
                  {c.name}
                </Text>
                <Text className="text-center text-caption text-fg-subtle" numberOfLines={1}>
                  {c.character}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function TitleSkeleton() {
  return (
    <View className="flex-1 bg-bg">
      <Skeleton height={340} style={{ borderRadius: 0 }} />
      <View className="gap-3 p-4">
        <Skeleton height={14} />
        <Skeleton height={14} />
        <Skeleton height={14} width="60%" />
        <Skeleton height={48} style={{ marginTop: 12 }} />
      </View>
    </View>
  );
}
