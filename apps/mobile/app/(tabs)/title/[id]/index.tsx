import { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, FlatList, Alert, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { useTitle, useUserTitle, useAddToList, useUpdateProgress, useRateTitle, useReviews, useTheories, useCreateReview, useCreateTheory, useTMDBMovieDetails, useTMDBTVDetails, useTMDBSeasonDetails, getTitleName } from '@cinefolify/core/hooks';
import { tmdb } from '@cinefolify/api/tmdb-client';
import { Box, Text as UIText, Card, Avatar, Button, Badge, Input, ModalNative as Modal, ActionSheet, Select, RatingStars, ReviewModal, TheoryModal, Skeleton } from '@cinefolify/ui';
import { cn, formatDate, formatRelativeTime, calculateWatchTime } from '@cinefolify/core/utils';
import { Heart, MessageSquare, Share2, Bookmark, Plus, Check, Clock, Star, ChevronRight, ChevronDown, Edit, Trash2, Flag, Eye, EyeOff, Film, Tv, PlayCircle, Download, ExternalLink, ArrowLeft, Lightbulb } from 'lucide-react-native';

const GENRE_MAP: Record<number, string> = {
  28: 'Ação', 12: 'Aventura', 16: 'Animação', 35: 'Comédia', 80: 'Crime',
  99: 'Documentário', 18: 'Drama', 10751: 'Família', 14: 'Fantasia', 36: 'História',
  27: 'Terror', 10402: 'Música', 9648: 'Mistério', 10749: 'Romance', 878: 'Ficção Científica',
  10770: 'Cinema TV', 53: 'Thriller', 10752: 'Guerra', 37: 'Faroeste',
};

export default function TitleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  // Formato do id: "movie-123" | "tv-456" | "123" (legado, assume filme)
  const rawId = id || '';
  const [prefix, rest] = rawId.includes('-') ? rawId.split('-') : ['movie', rawId];
  const mediaType: 'movie' | 'tv' = prefix === 'tv' ? 'tv' : 'movie';
  // titleId = id no TMDB (vem da rota); dbId = id interno em `titles`
  const titleId = parseInt(rest || '0', 10) || 0;

  const [activeTab, setActiveTab] = useState<'details' | 'reviews' | 'theories' | 'seasons'>('details');
  const [showAddToList, setShowAddToList] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<'watched' | 'watching' | 'interested'>('interested');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showTheoryModal, setShowTheoryModal] = useState(false);
  const [reviewType, setReviewType] = useState<'title' | 'episode'>('title');
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [selectedEpisode, setSelectedEpisode] = useState<number | null>(null);

  const { data: title, isLoading: titleLoading, error: titleError, refetch: refetchTitle } = useTitle(mediaType, titleId || null);
  const dbId = title?.id ?? null;
  const { data: userTitle, refetch: refetchUserTitle } = useUserTitle(user?.id || null, dbId);
  const { data: reviews, isLoading: reviewsLoading } = useReviews(dbId, { currentUserId: user?.id ?? null });
  const { data: theories, isLoading: theoriesLoading } = useTheories(dbId);

  const isMovie = mediaType === 'movie';

  const addToListMutation = useAddToList();
  const updateProgressMutation = useUpdateProgress();
  const rateTitleMutation = useRateTitle();
  const createReviewMutation = useCreateReview();
  const createTheoryMutation = useCreateTheory();

  // Só busca o tipo certo (antes disparava filme E série para todo título)
  const tmdbMovieDetails = useTMDBMovieDetails(isMovie ? titleId || null : null);
  const tmdbTVDetails = useTMDBTVDetails(!isMovie ? titleId || null : null);

  useFocusEffect(
    useCallback(() => {
      refetchTitle();
      refetchUserTitle();
    }, [refetchTitle, refetchUserTitle])
  );

  const tmdbDetails = isMovie ? tmdbMovieDetails.data : tmdbTVDetails.data;
  const tmdbLoading = isMovie ? tmdbMovieDetails.isLoading : tmdbTVDetails.isLoading;

  // Sem dbId o título não foi gravado no cache (ex.: falha de rede no upsert)
  const ensureSaved = () => {
    if (dbId) return true;
    Alert.alert('Não foi possível salvar', 'Este título ainda não está disponível. Tente de novo em instantes.');
    refetchTitle();
    return false;
  };

  const handleAddToList = async () => {
    if (!user || !ensureSaved()) return;
    await addToListMutation.mutateAsync({
      user_id: user.id,
      title_id: dbId!,
      status: selectedStatus,
    });
    setShowAddToList(false);
    refetchUserTitle();
  };

  const handleUpdateProgress = async (progress: any) => {
    if (!userTitle) return;
    await updateProgressMutation.mutateAsync({ id: userTitle.id, progress });
    refetchUserTitle();
  };

  const handleRate = async (rating: number, criteria: any[]) => {
    if (!userTitle) return;
    await rateTitleMutation.mutateAsync({ id: userTitle.id, rating_overall: rating, rating_criteria: criteria });
    refetchUserTitle();
  };

  const handleCreateReview = async (reviewData: any) => {
    if (!ensureSaved()) return;
    await createReviewMutation.mutateAsync({
      user_id: user!.id,
      title_id: dbId!,
      ...reviewData,
    });
    setShowReviewModal(false);
  };

  const handleCreateTheory = async (theoryData: any) => {
    if (!ensureSaved()) return;
    await createTheoryMutation.mutateAsync({
      user_id: user!.id,
      title_id: dbId!,
      ...theoryData,
    });
    setShowTheoryModal(false);
  };

  const genreList = (Array.isArray(title?.genres) ? title.genres : tmdbDetails?.genres ?? []) as { id: number; name: string }[];
  const genres = genreList.map((g) => GENRE_MAP[g.id] || g.name).join(' • ');

  if (titleLoading) {
    return <TitleDetailSkeleton />;
  }

  if (titleError || !title) {
    return (
      <Box className="flex-1 bg-bg items-center justify-center p-4">
        <UIText className="text-heading-md font-bold text-fg text-center mb-2">Título não encontrado</UIText>
        <Button variant="secondary" onPress={() => router.back()}>Voltar</Button>
      </Box>
    );
  }

  const backdropUrl = title.backdrop_path ? tmdb.getBackdropUrl(title.backdrop_path, 'w1280') : null;
  const posterUrl = title.poster_path ? tmdb.getImageUrl(title.poster_path, 'w342') : null;
  const year = title.release_date || title.first_air_date ? new Date(title.release_date || title.first_air_date!).getFullYear() : '—';
  const episodeRunTime = title.episode_run_time && title.episode_run_time.length > 0 ? title.episode_run_time[0] : null;
  // `titles` não guarda runtime de filme: vem do TMDB
  const minutes = (isMovie ? (tmdbMovieDetails.data?.runtime ?? null) : null) ?? episodeRunTime;
  const runtime = minutes ? `${Math.floor(minutes / 60)}h ${minutes % 60}min` : '—';

  return (
    <Box className="flex-1 bg-bg" style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          {backdropUrl && (
            <Image source={{ uri: backdropUrl }} style={styles.backdrop} resizeMode="cover" />
          )}
          <View style={styles.heroGradient} />
          <View style={styles.heroContent}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
              <ArrowLeft style={{ width: 24, height: 24, color: '#F9FBF2' } as any} />
            </TouchableOpacity>
            <View style={styles.titleInfo}>
              {posterUrl && (
                <Image source={{ uri: posterUrl }} style={styles.poster} resizeMode="cover" />
              )}
              <View style={styles.titleInfo}>
                <View style={styles.titleHeader}>
                  <UIText className="text-display-md font-bold text-white" numberOfLines={2}>
                    {getTitleName(title)}
                  </UIText>
                  <View style={styles.typeBadge}>
                    <UIText className={cn('text-xs font-medium px-2 py-1 rounded', isMovie ? 'bg-accent/90 text-white' : 'bg-success/90 text-white')}>
                      {isMovie ? 'Filme' : 'Série'}
                    </UIText>
                  </View>
                </View>
                <View style={styles.metaRow}>
                  <UIText className="text-body-md text-white/80 mr-4">{year}</UIText>
                  <UIText className="text-body-md text-white/80 mr-4">{runtime}</UIText>
                  {title.vote_average && (
                    <View style={styles.ratingBadge}>
                      <Star style={{ width: 16, height: 16, color: '#E8A33D', marginRight: 4 } as any} />
                      <UIText className="text-body-md font-semibold text-white">{title.vote_average.toFixed(1)}</UIText>
                    </View>
                  )}
                </View>
                {genres && (
                  <UIText className="text-body-sm text-white/70 mt-2" numberOfLines={2}>
                    {genres}
                  </UIText>
                )}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.section}>
            <UIText className="text-body-md text-fg mb-3 line-clamp-4">
              {title.overview || tmdbDetails?.overview || 'Sem descrição disponível.'}
            </UIText>
          </View>

          <View style={styles.section}>
            <View style={styles.actionRow}>
              <TouchableOpacity
                onPress={() => setShowAddToList(true)}
                style={[styles.actionBtn, userTitle && styles.actionBtnActive]}
                activeOpacity={0.8}
              >
                <UIText className="text-body-sm font-medium text-white">
                  {userTitle ? (STATUS_LABELS[userTitle.status] || 'Na lista') : '+ Minha Lista'}
                </UIText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowReviewModal(true)}
                style={styles.actionBtnOutline}
                activeOpacity={0.8}
              >
                <Plus style={{ width: 16, height: 16, color: '#373F51', marginRight: 4 } as any} />
                <UIText className="text-body-sm font-medium">Review</UIText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowTheoryModal(true)}
                style={styles.actionBtnOutline}
                activeOpacity={0.8}
              >
                <Plus style={{ width: 16, height: 16, color: '#373F51', marginRight: 4 } as any} />
                <UIText className="text-body-sm font-medium">Teoria</UIText>
              </TouchableOpacity>
            </View>
          </View>

          {tmdbDetails?.credits?.cast && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <UIText className="text-heading-sm font-bold text-fg">Elenco Principal</UIText>
              </View>
              <FlatList
                data={tmdbDetails.credits.cast.slice(0, 10)}
                keyExtractor={item => item.id.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.castItem} activeOpacity={0.7}>
                    {item.profile_path ? (
                      <Image
                        source={{ uri: tmdb.getProfileUrl(item.profile_path, 'w185')! }}
                        style={styles.castAvatar}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={[styles.castAvatar, styles.castAvatarPlaceholder]}>
                        <UIText className="text-body-sm font-bold text-fg-muted">{item.name.charAt(0)}</UIText>
                      </View>
                    )}
                    <UIText className="text-body-xs text-fg text-center mt-1" numberOfLines={1}>{item.name}</UIText>
                    <UIText className="text-body-xs text-fg-muted text-center" numberOfLines={1}>{item.character}</UIText>
                  </TouchableOpacity>
                )}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.castContent}
              />
            </View>
          )}

          <View style={styles.section}>
            <View style={styles.tabBar}>
              {[
                { key: 'details', label: 'Detalhes', count: null },
                { key: 'reviews', label: 'Reviews', count: reviews?.length },
                { key: 'theories', label: 'Teorias', count: theories?.length },
                ...(!isMovie ? [{ key: 'seasons', label: 'Temporadas', count: title.number_of_seasons }] : []),
              ].map(tab => (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key as any)}
                  style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
                >
                  <UIText className={cn('text-body-sm font-medium', activeTab === tab.key ? 'text-accent-text' : 'text-fg')}>
                    {tab.label}
                  </UIText>
                  {tab.count !== null && tab.count !== undefined && (
                    <Badge variant="secondary" className="ml-1 text-xs">
                      {tab.count}
                    </Badge>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            {activeTab === 'details' && <DetailsTab title={title} tmdbDetails={tmdbDetails} />}
            {activeTab === 'reviews' && <ReviewsTab reviews={reviews} loading={reviewsLoading} />}
            {activeTab === 'theories' && <TheoriesTab theories={theories} loading={theoriesLoading} />}
            {activeTab === 'seasons' && !isMovie && <SeasonsTab titleId={titleId} title={title} />}
          </View>
        </View>
      </ScrollView>

      {showAddToList && (
        <Modal visible={showAddToList} onClose={() => setShowAddToList(false)}>
          <View style={styles.modalContent}>
            <UIText className="text-heading-sm font-bold text-fg mb-4">Adicionar à lista</UIText>
            {[
              { key: 'watched', label: 'Assistido', icon: Check, color: '#2F7A52' },
              { key: 'watching', label: 'Assistindo', icon: Clock, color: '#CA460B' },
              { key: 'interested', label: 'Quero Assistir', icon: Heart, color: '#E8A33D' },
            ].map(opt => (
              <TouchableOpacity
                key={opt.key}
                onPress={() => setSelectedStatus(opt.key as any)}
                style={[styles.statusOption, selectedStatus === opt.key && styles.statusOptionSelected]}
              >
                <opt.icon style={{ width: 20, height: 20, marginRight: 12, color: opt.color } as any} />
                <UIText className="text-body-md text-fg">{opt.label}</UIText>
                {selectedStatus === opt.key && <Check style={{ width: 20, height: 20, color: '#CA460B' } as any} />}
              </TouchableOpacity>
            ))}
            <View style={styles.modalActions}>
              <Button variant="secondary" onPress={() => setShowAddToList(false)} style={{ flex: 1 }}>Cancelar</Button>
              <Button variant="primary" onPress={handleAddToList} style={{ flex: 1 }}>Adicionar</Button>
            </View>
          </View>
        </Modal>
      )}

      {showReviewModal && (
        <ReviewModal
          visible={showReviewModal}
          onClose={() => setShowReviewModal(false)}
          onSubmit={handleCreateReview}
          title={title}
          userTitle={userTitle}
          reviewType={reviewType}
          setReviewType={setReviewType}
          selectedSeason={selectedSeason}
          setSelectedSeason={setSelectedSeason}
          selectedEpisode={selectedEpisode}
          setSelectedEpisode={setSelectedEpisode}
          seasons={Array.isArray(title.seasons) ? title.seasons : []}
        />
      )}

      {showTheoryModal && (
        <TheoryModal
          visible={showTheoryModal}
          onClose={() => setShowTheoryModal(false)}
          onSubmit={handleCreateTheory}
          title={title}
        />
      )}
    </Box>
  );
}

const STATUS_LABELS: Record<string, string> = {
  watched: 'Assistido',
  watching: 'Assistindo',
  interested: 'Quero Assistir',
};

function DetailsTab({ title, tmdbDetails }: any) {
  return (
    <View style={styles.tabContent}>
      <View style={styles.detailGrid}>
        <DetailRow label="Status" value={title.status} />
        <DetailRow label="Lançamento" value={title.release_date || title.first_air_date ? formatDate(title.release_date || title.first_air_date!) : '—'} />
        <DetailRow label="Idioma Original" value={title.original_language?.toUpperCase() || '—'} />
        <DetailRow label="Orçamento" value={tmdbDetails?.budget ? `$${(tmdbDetails.budget / 1e6).toFixed(1)}M` : '—'} />
        <DetailRow label="Receita" value={tmdbDetails?.revenue ? `$${(tmdbDetails.revenue / 1e6).toFixed(1)}M` : '—'} />
        <DetailRow label="Temporadas" value={title.number_of_seasons || '—'} />
        <DetailRow label="Episódios" value={title.number_of_episodes || '—'} />
        <DetailRow label="Emissoras" value={tmdbDetails?.networks?.map((n: any) => n.name).join(', ') || '—'} />
      </View>
      {tmdbDetails?.production_companies?.length && (
        <View style={styles.detailSection}>
          <UIText className="text-body-sm font-semibold text-fg mb-2">Produção</UIText>
          <FlatList
            data={tmdbDetails.production_companies}
            keyExtractor={item => item.id.toString()}
            renderItem={({ item }) => (
              <View style={styles.companyItem}>
                {item.logo_path && (
                  <Image source={{ uri: `https://image.tmdb.org/t/p/w185${item.logo_path}` }} style={styles.companyLogo} resizeMode="contain" />
                )}
                <UIText className="text-body-sm text-fg">{item.name}</UIText>
              </View>
            )}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.companyContent}
          />
        </View>
      )}
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailItem}>
      <UIText className="text-body-sm text-fg-muted">{label}</UIText>
      <UIText className="text-body-sm font-medium text-fg">{value}</UIText>
    </View>
  );
}

function ReviewsTab({ reviews, loading }: any) {
  if (loading) return <ReviewsSkeleton />;
  if (!reviews?.length) {
    return (
      <Box className="py-12 items-center">
        <Heart style={{ width: 48, height: 48, color: '#8A90A0', opacity: 0.5 } as any} />
        <UIText className="text-body-md text-fg-muted text-center">Nenhuma review ainda</UIText>
        <UIText className="text-body-sm text-fg-muted text-center mt-1">Seja o primeiro a avaliar!</UIText>
      </Box>
    );
  }
  return (
    <FlatList
      data={reviews}
      keyExtractor={item => item.id}
      renderItem={({ item }) => <ReviewCard review={item} />}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      contentContainerStyle={styles.tabContent}
    />
  );
}

function ReviewCard({ review }: any) {
  const user = review.user;
  return (
    <Card className="p-4">
      <View style={styles.reviewHeader}>
        <TouchableOpacity activeOpacity={0.7}>
          <Avatar source={user?.avatar_url ? { uri: user.avatar_url } : undefined} fallback={user?.display_name?.charAt(0) || user?.username?.charAt(0) || 'U'} size="sm" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <UIText className="text-body-sm font-semibold text-fg">{user?.display_name || user?.username}</UIText>
          <UIText className="text-body-xs text-fg-muted">{formatRelativeTime(review.created_at)}</UIText>
        </View>
        <View style={styles.reviewRating}>
          {[...Array(10)].map((_, i) => (
            <UIText key={i} className={cn('text-body-sm', i < Math.round(review.rating_overall) ? 'text-warning' : 'text-fg-subtle')}>★</UIText>
          ))}
          <UIText className="text-body-sm font-medium text-fg ml-2">{review.rating_overall.toFixed(1)}</UIText>
        </View>
      </View>
      {review.spoilers && <Badge variant="outline" className="mt-2 mb-2 text-xs">⚠️ Spoilers</Badge>}
      <UIText className="text-body-md text-fg mb-2" numberOfLines={4}>{review.content}</UIText>
      {review.rating_criteria?.length && (
        <View style={styles.criteriaRow}>
          {review.rating_criteria.map((c: any, i: number) => (
            <Badge key={i} variant="outline" className="text-xs">{c.name}: {c.value}</Badge>
          ))}
        </View>
      )}
      <View style={styles.reviewActions}>
        <TouchableOpacity style={styles.reviewActionBtn} activeOpacity={0.7}>
          <Heart style={{ width: 20, height: 20, color: review.user_like ? '#F4743B' : '#8A90A0', fill: review.user_like ? '#F4743B' : undefined } as any} />
          <UIText className={cn('text-body-sm ml-1', review.user_like ? 'text-error' : 'text-fg-muted')}>{review.likes_count || 0}</UIText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.reviewActionBtn} activeOpacity={0.7}>
          <MessageSquare style={{ width: 20, height: 20, color: '#8A90A0' } as any} />
          <UIText className="text-body-sm text-fg-muted ml-1">{review.comments_count || 0}</UIText>
        </TouchableOpacity>
      </View>
    </Card>
  );
}

function TheoriesTab({ theories, loading }: any) {
  if (loading) return <TheoriesSkeleton />;
  if (!theories?.length) {
    return (
      <Box className="py-12 items-center">
        <Lightbulb style={{ width: 48, height: 48, color: '#8A90A0', opacity: 0.5 } as any} />
        <UIText className="text-body-md text-fg-muted text-center">Nenhuma teoria ainda</UIText>
      </Box>
    );
  }
  return (
    <FlatList
      data={theories}
      keyExtractor={item => item.id}
      renderItem={({ item }) => <TheoryCard theory={item} />}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      contentContainerStyle={styles.tabContent}
    />
  );
}

function TheoryCard({ theory }: any) {
  return (
    <Card className="p-4">
      <View style={styles.theoryCard}>
        <View style={styles.theoryIcon}>
          {theory.type === 'canvas' ? (
            <UIText className="text-xl">🎨</UIText>
          ) : (
            <UIText className="text-xl">📝</UIText>
          )}
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <View style={styles.theoryHeader}>
            <UIText className="text-body-md font-semibold text-fg">{theory.name}</UIText>
            <Badge variant={theory.is_private ? 'outline' : 'secondary'} className="text-xs">
              {theory.is_private ? 'Privada' : 'Pública'}
            </Badge>
          </View>
          {theory.markdown_content && (
            <UIText className="text-body-sm text-fg-muted mt-1 line-clamp-2">{theory.markdown_content}</UIText>
          )}
          {theory.canvas_json && (
            <UIText className="text-body-sm text-fg-muted mt-1">Canvas com {JSON.stringify(theory.canvas_json).length} chars</UIText>
          )}
          <UIText className="text-body-xs text-fg-muted mt-2">{formatRelativeTime(theory.created_at)}</UIText>
        </View>
      </View>
    </Card>
  );
}

function SeasonsTab({ titleId, title }: any) {
  return (
    <View style={styles.tabContent}>
      {title.seasons?.map((season: any) => (
        <TouchableOpacity key={season.season_number} style={styles.seasonCard} activeOpacity={0.7}>
          {season.poster_path && (
            <Image source={{ uri: tmdb.getImageUrl(season.poster_path, 'w185')! }} style={styles.seasonPoster} resizeMode="cover" />
          )}
          <View style={{ flex: 1, marginLeft: 12 }}>
            <UIText className="text-body-md font-semibold text-fg">Temporada {season.season_number}</UIText>
            <UIText className="text-body-sm text-fg-muted">{season.episode_count} episódios</UIText>
            <UIText className="text-body-xs text-fg-muted">{season.air_date ? formatDate(season.air_date) : 'Sem data'}</UIText>
          </View>
          <ChevronRight style={{ width: 20, height: 20, color: '#8A90A0' } as any} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

function TitleDetailSkeleton() {
  return (
    <Box className="flex-1 bg-bg">
      <View style={[styles.hero, { height: 300 }]}>
        <Skeleton style={styles.skeletonBackdrop} />
      </View>
      <View style={styles.content}>
        <View style={styles.section}>
          <Skeleton style={styles.skeletonTextLong} />
          <Skeleton style={styles.skeletonTextLong} />
        </View>
        <View style={styles.section}>
          <Skeleton style={styles.skeletonActionBtn} />
          <Skeleton style={styles.skeletonActionBtn} />
          <Skeleton style={styles.skeletonActionBtn} />
        </View>
      </View>
    </Box>
  );
}

function ReviewsSkeleton() {
  return (
    <View style={styles.tabContent}>
      {[1, 2, 3].map(i => (
        <Card key={i} className="mb-3 p-4">
          <Skeleton style={styles.skeletonReviewHeader} />
          <Skeleton style={styles.skeletonTextLong} />
          <Skeleton style={styles.skeletonTextShort} />
        </Card>
      ))}
    </View>
  );
}

function TheoriesSkeleton() {
  return (
    <View style={styles.tabContent}>
      {[1, 2].map(i => (
        <Card key={i} className="mb-3 p-4">
          <Skeleton style={styles.skeletonTheoryCard} />
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 100 },
  hero: { position: 'relative', height: 320 },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  heroGradient: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(28, 26, 24, 0.6)',
  },
  heroContent: { position: 'absolute', bottom: 20, left: 16, right: 16, flexDirection: 'row', gap: 16 },
  backBtn: { position: 'absolute', top: 60, left: 16, zIndex: 10, backgroundColor: 'rgba(28, 26, 24, 0.5)', padding: 8, borderRadius: 8 },
  poster: { width: 120, height: 180, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  titleInfo: { flex: 1, justifyContent: 'flex-end', paddingBottom: 8 },
  titleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  typeBadge: { flexShrink: 0 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(28, 26, 24, 0.5)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  content: { paddingHorizontal: 16, paddingTop: 16 },
  section: { marginBottom: 24 },
  sectionHeader: { marginBottom: 12 },
  actionRow: { flexDirection: 'row', gap: 8 },
  actionBtn: { flex: 1, backgroundColor: '#F4743B', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  actionBtnActive: { backgroundColor: '#2F7A52' },
  actionBtnOutline: { flex: 1, borderWidth: 1, borderColor: '#E3E6DA', backgroundColor: '#F9FBF2', paddingVertical: 12, borderRadius: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 },
  tabBar: { flexDirection: 'row', gap: 8, marginBottom: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E3E6DA', paddingBottom: 8 },
  tabBtn: { paddingVertical: 8, paddingHorizontal: 12 },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: '#F4743B' },
  tabContent: { paddingBottom: 24 },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  detailItem: { width: '48%', minWidth: 140 },
  detailSection: { marginTop: 16 },
  companyContent: { gap: 12, paddingHorizontal: 16 },
  companyItem: { alignItems: 'center', width: 100 },
  companyLogo: { width: 60, height: 60, marginBottom: 4, borderRadius: 8 },
  castContent: { gap: 12, paddingHorizontal: 16 },
  castItem: { width: 80, alignItems: 'center' },
  castAvatar: { width: 80, height: 80, borderRadius: 40 },
  castAvatarPlaceholder: { backgroundColor: '#EFF1E6', justifyContent: 'center', alignItems: 'center' },
  seasonCard: { flexDirection: 'row', gap: 12, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E3E6DA' },
  seasonPoster: { width: 80, height: 45, borderRadius: 6 },
  modalContent: { padding: 24, gap: 16 },
  statusOption: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#EFF1E6', borderRadius: 10, justifyContent: 'space-between' },
  statusOptionSelected: { backgroundColor: '#FDE3D6', borderWidth: 1, borderColor: '#F4743B' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  reviewRating: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  reviewActions: { flexDirection: 'row', gap: 16, marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E3E6DA' },
  reviewActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  criteriaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  theoryCard: { flexDirection: 'row', gap: 12 },
  theoryIcon: { width: 40, height: 40, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  theoryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  separator: { height: 16 },
  skeletonBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  skeletonTextLong: { height: 16, width: '100%', borderRadius: 4, marginBottom: 8 },
  skeletonTextShort: { height: 16, width: '60%', borderRadius: 4 },
  skeletonActionBtn: { height: 48, borderRadius: 10, marginRight: 8, flex: 1 },
  skeletonReviewHeader: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 12 },
  skeletonTheoryCard: { height: 60, flexDirection: 'row', gap: 12 },
});