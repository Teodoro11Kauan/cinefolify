import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { tmdb } from '@cinefolify/api/tmdb-client';
import {
  getTitleName,
  useReviews,
  useSetEpisodesWatched,
  useTheories,
  useTitle,
  useTMDBMovieDetails,
  useTMDBSeasonDetails,
  useTMDBTVDetails,
  useUserTitle,
} from '@cinefolify/core/hooks';
import { airedEpisodes,
  cn,
  countWatched,
  formatDate,
  isEpisodeWatched,
  nextEpisode,
  parseProgress,
  parseTitleRouteId,
  watchedInSeason,
  type WatchProgress,
} from '@cinefolify/core/utils';
import { Avatar, Button, Card, Segmented, Skeleton, Text, formatRating, useThemeColors, useToast } from '@cinefolify/ui';
import { Backdrop, Poster } from '../../src/components/Poster';
import { ContentCard, fromReview, fromTheory } from '../../src/components/ContentCard';
import { EmptyState, Enter, IconButton, ProgressBar } from '../../src/components/bits';
import { ListEntrySheet } from '../../src/components/ListEntrySheet';
import { useRequireUser } from '../../src/lib/session';
import { useAuth } from '@cinefolify/api/supabase-provider';

type Status = 'watched' | 'watching' | 'interested';
const STATUS_LABEL: Record<Status, string> = { interested: 'Quero ver', watching: 'Assistindo', watched: 'Assistido' };
const STATUS_ICON: Record<Status, keyof typeof Ionicons.glyphMap> = {
  interested: 'bookmark',
  watching: 'play-circle',
  watched: 'checkmark-circle',
};

interface Season {
  season_number: number;
  episode_count: number;
  name?: string;
  air_date?: string | null;
}

type Tab = 'episodes' | 'reviews' | 'theories' | 'details';

const HERO = 360;

export default function TitleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const requireUser = useRequireUser();
  const { toast } = useToast();
  const colors = useThemeColors();

  // Formato do id: "movie-123" | "tv-456" ("123" sozinho = filme, links antigos)
  const parsed = parseTitleRouteId(id) ?? (id && /^\d+$/.test(id) ? { type: 'movie' as const, tmdbId: parseInt(id, 10) } : null);
  const mediaType = parsed?.type ?? 'movie';
  const tmdbId = parsed?.tmdbId ?? 0;
  const isMovie = mediaType === 'movie';

  const [tab, setTab] = useState<Tab>(isMovie ? 'reviews' : 'episodes');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const { data: title, isLoading, error, refetch } = useTitle(mediaType, tmdbId || null);
  const dbId = title?.id ?? null;
  const userTitle = useUserTitle(user?.id ?? null, dbId);
  const reviews = useReviews(dbId, { currentUserId: user?.id ?? null });
  const theories = useTheories(dbId, user?.id ?? null);
  const movieDetails = useTMDBMovieDetails(isMovie ? tmdbId || null : null);
  const tvDetails = useTMDBTVDetails(!isMovie ? tmdbId || null : null);
  const details = isMovie ? movieDetails.data : tvDetails.data;

  /** Gravar algo exige login e o título salvo em `titles`. */
  const ready = (): string | null => {
    const uid = requireUser();
    if (!uid) return null;
    if (!dbId) {
      toast({ type: 'error', title: 'O título ainda está carregando', description: 'Tente de novo em instantes.' });
      refetch();
      return null;
    }
    return uid;
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetch(), reviews.refetch(), theories.refetch(), userTitle.refetch()]);
    setRefreshing(false);
  };

  if (!parsed) {
    return (
      <View className="flex-1 bg-bg">
        <EmptyState icon="alert-circle-outline" title="Link inválido" description="Esse endereço não aponta para um filme ou série." action={<Button onPress={() => router.replace('/')}>Ir para o início</Button>} />
      </View>
    );
  }
  if (isLoading) return <TitleSkeleton />;
  if (error || !title) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-bg p-6">
        <Text className="text-center text-heading-md">Não encontramos este título</Text>
        <Text className="text-center text-body-sm text-fg-muted">{error?.message ?? 'Pode ter saído do TMDB.'}</Text>
        <Button variant="secondary" onPress={() => router.back()}>
          Voltar
        </Button>
      </View>
    );
  }

  const name = getTitleName(title);
  const seasons = ((Array.isArray(title.seasons) && title.seasons.length ? title.seasons : tvDetails.data?.seasons ?? []) as unknown as Season[]).filter(
    (s) => s.season_number > 0 && s.episode_count > 0
  );
  const totalEpisodes = seasons.reduce((n, s) => n + s.episode_count, 0) || title.number_of_episodes || null;
  const progress = parseProgress(userTitle.data?.progress);
  const aired = isMovie ? undefined : airedEpisodes(tvDetails.data?.seasons ?? seasons, tvDetails.data?.last_episode_to_air);
  const entry = userTitle.data;
  const genres = ((Array.isArray(title.genres) && title.genres.length ? title.genres : details?.genres ?? []) as { id: number; name: string }[])
    .map((g) => g.name)
    .slice(0, 3)
    .join(' · ');
  const minutes = isMovie ? movieDetails.data?.runtime ?? title.runtime ?? null : title.episode_run_time?.[0] ?? null;
  const year = (title.release_date || title.first_air_date || '').slice(0, 4) || null;

  const writeReview = () => ready() && router.push(`/review/editor?title=${mediaType}-${tmdbId}` as Href);
  const writeTheory = () => ready() && router.push(`/theory/editor?title=${mediaType}-${tmdbId}` as Href);

  // Série sem temporadas no TMDB ainda: não existe aba de episódios
  const activeTab: Tab = tab === 'episodes' && !seasons.length ? 'reviews' : tab;
  const tabs: { value: Tab; label: string }[] = [
    ...(!isMovie && seasons.length ? [{ value: 'episodes' as const, label: 'Episódios' }] : []),
    { value: 'reviews', label: `Reviews${reviews.data?.length ? ` ${reviews.data.length}` : ''}` },
    { value: 'theories', label: `Teorias${theories.data?.length ? ` ${theories.data.length}` : ''}` },
    { value: 'details', label: 'Detalhes' },
  ];

  return (
    <View className="flex-1 bg-bg">
      <ScrollView
        contentContainerClassName="pb-28"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F4743B" progressViewOffset={insets.top} />}
      >
        {/* Hero: backdrop com véu Carbon; pôster vaza para baixo do hero */}
        <View style={{ height: HERO }} className="justify-end">
          <Backdrop path={title.backdrop_path} height={HERO} />
          <View className="absolute inset-0 bg-[#1B1B1E]/55" />
          <View className="absolute inset-x-0 bottom-0 h-24 bg-[#1B1B1E]/40" />
          <View className="absolute left-2 right-2 flex-row justify-between" style={{ top: insets.top + 4 }}>
            <IconButton icon="chevron-back" label="Voltar" color="#F9FBF2" className="bg-[#1B1B1E]/45" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          </View>
          <Enter className="gap-1.5 px-5 pb-6 pr-36">
            <View className="self-start rounded-md bg-[#F4743B] px-2 py-0.5">
              <Text className="text-caption font-semibold text-[#1B1B1E]">{isMovie ? 'Filme' : 'Série'}</Text>
            </View>
            <Text className="text-display-sm text-[#F9FBF2]" numberOfLines={3}>
              {name}
            </Text>
            <Text className="text-body-sm text-[#F9FBF2]/80" numberOfLines={1}>
              {[year, minutes ? `${Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)}h ` : ''}${minutes % 60}min` : null, genres || null]
                .filter(Boolean)
                .join('  ·  ')}
            </Text>
          </Enter>
          <View className="absolute -bottom-10 right-5" style={{ transform: [{ rotate: '2deg' }] }}>
            <Poster path={title.poster_path} title={name} size="md" className="border-2 border-[#F9FBF2] shadow-strong" />
          </View>
        </View>

        <View className="gap-6 px-5 pt-5">
          <View className="flex-row items-center gap-4 pr-32">
            {title.vote_average ? (
              <View>
                <Text className="text-caption text-fg-muted">TMDB</Text>
                <View className="flex-row items-center gap-1">
                  <Ionicons name="star" size={14} color="#E8A33D" />
                  <Text className="text-body-md font-semibold">{Number(title.vote_average).toFixed(1)}</Text>
                </View>
              </View>
            ) : null}
            {entry?.rating_overall != null ? (
              <View>
                <Text className="text-caption text-fg-muted">Sua nota</Text>
                <Text className="text-body-md font-semibold">{formatRating(Number(entry.rating_overall))}</Text>
              </View>
            ) : null}
          </View>

          <Text className="text-body-md text-fg-muted" numberOfLines={6}>
            {title.overview || details?.overview || 'Sem sinopse em português.'}
          </Text>

          <View className="gap-2">
            <Button
              size="lg"
              variant={entry ? 'secondary' : 'primary'}
              onPress={() => ready() && setSheetOpen(true)}
              icon={<Ionicons name={entry ? STATUS_ICON[entry.status as Status] : 'add'} size={18} color={entry ? colors['secondary-text'] : colors['accent-foreground']} />}
            >
              {entry ? `${STATUS_LABEL[entry.status as Status]} · editar` : 'Pôr na minha lista'}
            </Button>
            <View className="flex-row gap-2">
              <Button className="flex-1" variant="outline" onPress={writeReview} icon={<Ionicons name="create-outline" size={17} color={colors.fg} />}>
                Review
              </Button>
              <Button className="flex-1" variant="outline" onPress={writeTheory} icon={<Ionicons name="bulb-outline" size={17} color={colors.fg} />}>
                Teoria
              </Button>
            </View>
          </View>

          {!isMovie && seasons.length > 0 && totalEpisodes ? (
            <ProgressCard progress={progress} total={totalEpisodes} seasons={seasons} userId={user?.id ?? null} titleId={dbId} ready={ready} onReview={writeReview} />
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            <Segmented value={activeTab} onChange={setTab} options={tabs} className="min-w-full" accessibilityLabel="Seções do título" />
          </ScrollView>

          {activeTab === 'episodes' && (
            <View className="gap-3">
              {seasons.map((s) => (
                <SeasonRow key={s.season_number} season={s} tvId={tmdbId} progress={progress} userId={user?.id ?? null} titleId={dbId} totalEpisodes={totalEpisodes} ready={ready} />
              ))}
            </View>
          )}

          {activeTab === 'reviews' &&
            (reviews.isLoading ? (
              <View className="gap-3">
                <Skeleton height={140} />
                <Skeleton height={140} />
              </View>
            ) : !reviews.data?.length ? (
              <EmptyState icon="chatbubble-ellipses-outline" title="Ninguém escreveu sobre este título." description="A primeira review costuma puxar as outras." action={<Button size="sm" onPress={writeReview}>Escrever a primeira</Button>} />
            ) : (
              <View className="gap-3">
                {reviews.data.map((r, i) => (
                  <Enter key={r.id} index={i}>
                    <ContentCard item={fromReview(r, mediaType)} currentUserId={user?.id ?? null} />
                  </Enter>
                ))}
              </View>
            ))}

          {activeTab === 'theories' &&
            (theories.isLoading ? (
              <Skeleton height={110} />
            ) : !theories.data?.length ? (
              <EmptyState icon="bulb-outline" title="Nenhuma teoria por aqui." description="Viu uma pista que ninguém reparou? Anota antes que esqueça." action={<Button size="sm" onPress={writeTheory}>Lançar teoria</Button>} />
            ) : (
              <View className="gap-3">
                {theories.data.map((t, i) => (
                  <Enter key={t.id} index={i}>
                    <ContentCard item={fromTheory(t, mediaType)} currentUserId={user?.id ?? null} />
                  </Enter>
                ))}
              </View>
            ))}

          {activeTab === 'details' && <Details title={title} details={details} />}
        </View>
      </ScrollView>

      {user && dbId ? (
        <ListEntrySheet visible={sheetOpen} onClose={() => setSheetOpen(false)} userId={user.id} titleId={dbId} titleName={name} entry={entry} isMovie={isMovie} airedEpisodes={aired} />
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Progresso de episódios
// ---------------------------------------------------------------------------

interface ProgressDeps {
  userId: string | null;
  titleId: number | null;
  ready: () => string | null;
}

function useToggleEpisodes({ userId, titleId, ready }: ProgressDeps, totalEpisodes: number | null) {
  const mutation = useSetEpisodesWatched();
  const { toast } = useToast();
  return (season: number, episodes: number[], watched: boolean) => {
    if (!ready()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // mutateAsync: com toques seguidos, o onError do mutate só avisa sobre o último
    mutation
      .mutateAsync({ userId: userId!, titleId: titleId!, season, episodes, watched, totalEpisodes })
      .catch((e: Error) => toast({ type: 'error', title: 'Não deu para salvar o progresso', description: e.message }));
  };
}

function ProgressCard({
  progress,
  total,
  seasons,
  onReview,
  ...deps
}: { progress: WatchProgress; total: number; seasons: Season[]; onReview: () => void } & ProgressDeps) {
  const colors = useThemeColors();
  const toggle = useToggleEpisodes(deps, total);
  const watched = Math.min(countWatched(progress), total);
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
      <ProgressBar value={watched / total} className="h-2" />
      {done ? (
        <Pressable onPress={onReview} accessibilityRole="button">
          <Text className="text-body-sm font-medium text-success">Série concluída. Que tal escrever uma review?</Text>
        </Pressable>
      ) : next ? (
        <Button variant="secondary" size="sm" onPress={() => toggle(next.season, [next.episode], true)} icon={<Ionicons name="checkmark" size={16} color={colors['secondary-text']} />}>
          {`Vi o T${next.season}E${next.episode}`}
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
        <View className="flex-1 gap-1">
          <Text className="text-body-md font-semibold">Temporada {season.season_number}</Text>
          <ProgressBar value={seen / season.episode_count} />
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
                <Pressable onPress={() => toggle(season.season_number, aired, !complete)} className="flex-row items-center justify-end px-4 pt-3 active:opacity-60" accessibilityRole="button">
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
                    <Ionicons name={watched ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={watched ? colors.success : colors['border-strong']} />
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
// Detalhes
// ---------------------------------------------------------------------------

function Details({ title, details }: { title: any; details: any }) {
  const release = title.release_date || title.first_air_date;
  const rows: [string, string | number | null | undefined][] = [
    ['Lançamento', release ? formatDate(release) : null],
    ['Título original', title.original_title && title.original_title !== title.title ? title.original_title : null],
    ['Situação', details?.status ?? title.status],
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
      <Text className="text-caption text-fg-subtle">Dados e imagens: TMDB. Este produto usa a API do TMDB, mas não é endossado por ela.</Text>
    </View>
  );
}

function TitleSkeleton() {
  return (
    <View className="flex-1 bg-bg">
      <Skeleton height={HERO} style={{ borderRadius: 0 }} />
      <View className="gap-3 p-5">
        <Skeleton height={14} />
        <Skeleton height={14} />
        <Skeleton height={14} width="60%" />
        <Skeleton height={52} style={{ marginTop: 12 }} />
      </View>
    </View>
  );
}
