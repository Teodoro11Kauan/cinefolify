import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, RefreshControl, Image, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { CheckCircle, Clock, Heart, Filter, ChevronRight, Trash2, Edit, ArrowUpDown, Film } from 'lucide-react-native';
import { useAuth } from '@cinefolify/api/supabase-provider';
import { useUserTitles, useUpdateProgress, useRateTitle, useDeleteUserTitle } from '@cinefolify/core/hooks';
import { tmdb, type TMDBMedia } from '@cinefolify/api/tmdb-client';
import { Box, Text as UIText, Input, Card, Badge, Select, Modal, Button, Skeleton } from '@cinefolify/ui';
import { cn, formatDate, calculateWatchTime } from '@cinefolify/core/utils';

const STATUS_LABELS: Record<string, string> = {
  watched: 'Assistidos',
  watching: 'Assistindo',
  interested: 'Quero Assistir',
};

const STATUS_ICONS = {
  watched: CheckCircle,
  watching: Clock,
  interested: Heart,
};

const STATUS_COLORS = {
  watched: { backgroundColor: '#E8F5E9', color: '#2F7A52', borderColor: '#A5D6A7' },
  watching: { backgroundColor: '#FFF3E0', color: '#CA460B', borderColor: '#FFE0B2' },
  interested: { backgroundColor: '#FFF8E1', color: '#E8A33D', borderColor: '#FFECB3' },
};

type ListStatus = 'watched' | 'watching' | 'interested';

function StatCard({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: React.ComponentType<{ style?: any }>; color: string }) {
  return (
    <Card className="p-4 flex-1 min-w-[80px]">
      <View style={styles.statsRow}>
        <Icon style={{ width: 20, height: 20, color } as any} />
        <UIText style={styles.statLabel}>{label}</UIText>
      </View>
      <UIText style={styles.statValue}>{value}</UIText>
    </Card>
  );
}

function TitleListItem({ item, onPress, onEdit, onDelete, status }: { item: any; onPress: () => void; onEdit: () => void; onDelete: () => void; status: ListStatus }) {
  const title = item.titles;
  if (!title) return null;

  const isMovie = title.type === 'movie';
  const posterUrl = title.poster_path ? tmdb.getImageUrl(title.poster_path, 'w185') : null;
  const year = title.release_date || title.first_air_date ? new Date(title.release_date || title.first_air_date!).getFullYear() : '—';
  const progress = item.progress as any;
  const currentEp = progress?.episode;
  const currentSeason = progress?.season;
  const watchedEps = progress?.watched_episodes?.length || 0;
  const totalEps = title.number_of_episodes || 0;

  return (
    <TouchableOpacity onPress={onPress} style={styles.listItem} activeOpacity={0.8}>
      <View style={styles.posterWrapper}>
        {posterUrl ? (
          <Image source={{ uri: posterUrl }} style={styles.poster} resizeMode="cover" />
        ) : (
          <View style={[styles.poster, styles.posterPlaceholder]}>
            <Film style={{ width: 32, height: 32, color: '#8A90A0' } as any} />
          </View>
        )}
        <View style={styles.statusBadge}>
          <UIText style={[
            styles.statusBadgeText,
            STATUS_COLORS[status]
          ]}>
            {STATUS_LABELS[status]}
          </UIText>
        </View>
        {status === 'watching' && totalEps > 0 && (
          <View style={styles.progressRing}>
            <UIText style={styles.progressText}>
              {watchedEps}/{totalEps}
            </UIText>
          </View>
        )}
      </View>
      <View style={[styles.info, { flex: 1 }]}>
        <View style={styles.titleRow}>
          <UIText style={[styles.title, { fontSize: 16, fontWeight: '600', color: '#373F51' }]} numberOfLines={2}>
            {title.title}
          </UIText>
          <TouchableOpacity onPress={onEdit} style={styles.actionBtn} activeOpacity={0.7}>
            <Edit style={{ width: 16, height: 16, color: '#8A90A0' } as any} />
          </TouchableOpacity>
        </View>
        <View style={styles.meta}>
          <UIText style={styles.metaText}>{year}</UIText>
          {title.vote_average && (
            <UIText style={styles.ratingText}>
              {title.vote_average.toFixed(1)}
            </UIText>
          )}
        </View>
        {status === 'watching' && isMovie && progress?.watched_episodes && (
          <UIText style={styles.progressInfoText}>
            Progresso: {progress.watched_episodes.length} episódios
          </UIText>
        )}
        {status === 'watching' && !isMovie && currentSeason && currentEp && (
          <UIText style={styles.progressInfoText}>
            S{currentSeason.toString().padStart(2, '0')}E{currentEp.toString().padStart(2, '0')}
          </UIText>
        )}
        {item.rating_overall && (
          <UIText style={styles.userRatingText}>
            Sua nota: {item.rating_overall.toFixed(1)}
          </UIText>
        )}
        {item.notes && (
          <UIText style={styles.notesText}>
            {item.notes}
          </UIText>
        )}
      </View>
      <TouchableOpacity onPress={onDelete} style={styles.deleteBtn} activeOpacity={0.7}>
        <Trash2 style={{ width: 20, height: 20, color: '#F4743B' } as any} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

function EmptyState({ status }: { status: ListStatus }) {
  const Icon = STATUS_ICONS[status];
  const messages = {
    watched: 'Nenhum filme ou série marcado como assistido ainda.',
    watching: 'Nada em progresso no momento. Adicione algo à lista!',
    interested: 'Sua watchlist está vazia. Descubra algo novo na busca!',
  };

  return (
    <View style={styles.emptyContainer}>
      <Icon style={styles.emptyIcon} />
      <UIText style={styles.emptyTitle}>
        {STATUS_LABELS[status]} vazia
      </UIText>
      <UIText style={styles.emptyText}>
        {messages[status]}
      </UIText>
    </View>
  );
}

export default function ListsScreen() {
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<ListStatus>('watched');
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'updated_at' | 'rating_overall' | 'title' | 'release_date'>('updated_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const { data: userTitles, isLoading, error, refetch } = useUserTitles(user?.id || null, activeTab);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const updateMutation = useUpdateProgress();
  const rateMutation = useRateTitle();

  const handleProgressUpdate = async (item: any, newProgress: any) => {
    await updateMutation.mutateAsync({ id: item.id, progress: newProgress });
  };

  const handleRate = async (item: any, rating: number, criteria: any[]) => {
    await rateMutation.mutateAsync({ id: item.id, rating_overall: rating, rating_criteria: criteria });
  };

  const handleDelete = async (id: string) => {
    // TODO: implement delete mutation
    console.log('Delete:', id);
  };

  if (authLoading) {
    return (
      <Box className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator size="large" color="#F4743B" />
      </Box>
    );
  }

  if (!user) {
    return (
      <Box className="flex-1 bg-bg items-center justify-center p-4">
        <UIText className="text-heading-md font-bold text-fg text-center mb-2">
          Faça login para ver suas listas
        </UIText>
        <UIText className="text-body-md text-fg-muted text-center">
          Suas listas de assistidos, assistindo e quero assistir aparecerão aqui.
        </UIText>
      </Box>
    );
  }

  const stats = {
    watched: userTitles?.filter(t => t.status === 'watched').length || 0,
    watching: userTitles?.filter(t => t.status === 'watching').length || 0,
    interested: userTitles?.filter(t => t.status === 'interested').length || 0,
  };

  const currentList = userTitles?.filter(t => t.status === activeTab) || [];
  const sortedList = [...currentList].sort((a, b) => {
    let aVal: any;
    let bVal: any;
    if (sortBy === 'title') {
      aVal = a.titles?.title || '';
      bVal = b.titles?.title || '';
    } else if (sortBy === 'release_date') {
      aVal = a.titles?.release_date || a.titles?.first_air_date || '';
      bVal = b.titles?.release_date || b.titles?.first_air_date || '';
    } else {
      aVal = a[sortBy];
      bVal = b[sortBy];
    }
    if (aVal === null || aVal === undefined) return 1;
    if (bVal === null || bVal === undefined) return -1;
    const cmp = aVal > bVal ? 1 : -1;
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  return (
    <Box className="flex-1 bg-bg" style={{ flex: 1 }}>
      <View style={styles.header}>
        <UIText className="text-display-md font-bold text-fg">Minhas Listas</UIText>
        <View style={styles.statsRow}>
          {(['watched', 'watching', 'interested'] as ListStatus[]).map(status => {
            const Icon = STATUS_ICONS[status];
            const isActive = activeTab === status;
            return (
              <TouchableOpacity
                key={status}
                onPress={() => setActiveTab(status)}
                style={[styles.statTab, isActive && styles.statTabActive]}
              >
                <Icon style={[{ width: 16, height: 16, marginRight: 4, color: isActive ? '#F4743B' : '#8A90A0' }] as any} />
                <UIText style={[{ fontSize: 14, fontWeight: '500', color: isActive ? '#F4743B' : '#646B7D' }] as any}>
                  {STATUS_LABELS[status]}
                </UIText>
                <UIText style={[{ fontSize: 14, fontWeight: '700', marginLeft: 8, color: isActive ? '#F4743B' : '#8A90A0' }] as any}>
                  {stats[status]}
                </UIText>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.toolbar}>
        <TouchableOpacity onPress={() => setShowFilters(!showFilters)} style={styles.filterBtn}>
          <Filter style={styles.icon} />
          <UIText style={styles.toolbarText}>Filtros</UIText>
          <ArrowUpDown style={styles.icon} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => {
          setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        }} style={styles.sortBtn}>
          <UIText style={styles.toolbarTextMuted}>
            {sortBy === 'updated_at' ? 'Recentes' : sortBy === 'rating_overall' ? 'Nota' : sortBy === 'title' ? 'Título' : 'Lançamento'}
          </UIText>
          <ArrowUpDown style={[styles.icon, { transform: [{ rotate: sortOrder === 'asc' ? '180deg' : '0deg' }] }]} />
        </TouchableOpacity>
      </View>

      {showFilters && (
        <View style={styles.filterPanel}>
          <UIText style={styles.filterTitle}>Ordenar por</UIText>
          <View style={styles.filterOptions}>
            {[
              { key: 'updated_at', label: 'Mais recentes' },
              { key: 'rating_overall', label: 'Minha nota' },
              { key: 'title', label: 'Título (A-Z)' },
              { key: 'release_date', label: 'Ano de lançamento' },
            ].map(opt => (
              <TouchableOpacity
                key={opt.key}
                onPress={() => {
                  if (sortBy === opt.key) {
                    setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                  } else {
                    setSortBy(opt.key as any);
                    setSortOrder('desc');
                  }
                  setShowFilters(false);
                }}
                style={[styles.filterOption, sortBy === opt.key && styles.filterOptionActive]}
              >
                <UIText style={[
                  styles.filterOptionText,
                  sortBy === opt.key && styles.filterOptionTextActive
                ]}>
                  {opt.label}
                </UIText>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#F4743B']} />
        }
        contentContainerStyle={styles.listContainer}
      >
        {isLoading ? (
          <View style={styles.skeletonContainer}>
            {[1, 2, 3].map((_, i) => (
              <View key={i} style={styles.skeletonItem}>
                <Skeleton style={[styles.poster, styles.skeletonPoster]} />
                <View style={{ flex: 1, gap: 8, paddingLeft: 12 }}>
                  <Skeleton style={styles.skeletonTitle} />
                  <Skeleton style={styles.skeletonMeta} />
                </View>
              </View>
            ))}
          </View>
        ) : sortedList.length === 0 ? (
          <EmptyState status={activeTab} />
        ) : (
          <FlatList
            data={sortedList}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <TitleListItem
                item={item}
                onPress={() => {}}
                onEdit={() => {}}
                onDelete={() => handleDelete(item.id)}
                status={activeTab}
              />
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={<EmptyState status={activeTab} />}
          />
        )}
      </ScrollView>
    </Box>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  statTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#EFF1E6',
    flex: 1,
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  statTabActive: {
    backgroundColor: '#FDE3D6',
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E3E6DA',
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#EFF1E6',
    borderRadius: 8,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  filterPanel: {
    padding: 16,
    backgroundColor: '#F9FBF2',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E3E6DA',
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3E6DA',
  },
  filterOptionActive: {
    borderColor: '#F4743B',
    backgroundColor: '#FDE3D6',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  listItem: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  posterWrapper: {
    position: 'relative',
    width: 64,
    height: 96,
    borderRadius: 8,
    overflow: 'hidden',
    flexShrink: 0,
  },
  poster: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  posterPlaceholder: {
    backgroundColor: '#EFF1E6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
  },
  progressRing: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(28, 26, 24, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  info: {
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
    paddingRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  title: {
    flex: 1,
    marginRight: 8,
  },
  actionBtn: {
    padding: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  notes: {
    fontStyle: 'italic',
  },
  deleteBtn: {
    padding: 8,
    justifyContent: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E3E6DA',
    marginLeft: 76,
  },
  skeletonContainer: {
    paddingBottom: 100,
  },
  skeletonItem: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 16,
  },
  skeletonPoster: {
    width: 64,
    height: 96,
    borderRadius: 8,
  },
  skeletonTitle: {
    height: 20,
    width: '70%',
    borderRadius: 4,
  },
  skeletonMeta: {
    height: 14,
    width: '40%',
    borderRadius: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  // New styles for native components
  statLabel: {
    fontSize: 14,
    color: '#646B7D',
    marginLeft: 8,
  },
  statValue: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '600',
    letterSpacing: 0,
    fontFamily: 'Comfortaa_700Bold',
    color: '#373F51',
    marginTop: 4,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#373F51',
  },
  metaText: {
    fontSize: 14,
    color: '#646B7D',
  },
  ratingText: {
    fontSize: 14,
    color: '#CA460B',
    fontWeight: '500',
  },
  progressInfoText: {
    fontSize: 14,
    color: '#646B7D',
    marginTop: 4,
  },
  userRatingText: {
    fontSize: 14,
    color: '#E8A33D',
    fontWeight: '500',
    marginTop: 4,
  },
  notesText: {
    fontSize: 14,
    color: '#646B7D',
    marginTop: 4,
    fontStyle: 'italic',
  },
  emptyIcon: {
    width: 64,
    height: 64,
    color: '#8A90A0',
    opacity: 0.5,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '600',
    letterSpacing: 0,
    fontFamily: 'Comfortaa_700Bold',
    color: '#373F51',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    letterSpacing: 0,
    fontFamily: 'Poppins_400Regular',
    color: '#646B7D',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  // Icon styles
  icon: {
    width: 20,
    height: 20,
    color: '#646B7D',
  },
  iconActive: {
    color: '#CA460B',
  },
  iconInactive: {
    color: '#8A90A0',
  },
  textActive: {
    color: '#CA460B',
  },
  textInactive: {
    color: '#646B7D',
  },
  countActive: {
    color: '#CA460B',
  },
  countInactive: {
    color: '#8A90A0',
  },
  toolbarText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#373F51',
    marginLeft: 8,
  },
  toolbarTextMuted: {
    fontSize: 14,
    fontWeight: '500',
    color: '#646B7D',
    marginRight: 8,
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#373F51',
    marginBottom: 8,
  },
  filterOptionText: {
    fontSize: 14,
    color: '#373F51',
  },
  filterOptionTextActive: {
    color: '#CA460B',
    fontWeight: '600',
  },
});
