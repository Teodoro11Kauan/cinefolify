import { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Keyboard, Image } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useRouter } from 'expo-router';
import { Search, Film, Tv, X, ChevronRight } from 'lucide-react-native';
import { useDebounce } from '@cinefolify/core/hooks';
import { tmdb, type TMDBMedia } from '@cinefolify/api/tmdb-client';
import { Box, Text as UIText, Input, Card, Skeleton } from '@cinefolify/ui';
import { cn } from '@cinefolify/core/utils';

const GENRE_MAP: Record<number, string> = {
  28: 'Ação', 12: 'Aventura', 16: 'Animação', 35: 'Comédia', 80: 'Crime',
  99: 'Documentário', 18: 'Drama', 10751: 'Família', 14: 'Fantasia', 36: 'História',
  27: 'Terror', 10402: 'Música', 9648: 'Mistério', 10749: 'Romance', 878: 'Ficção Científica',
  10770: 'Cinema TV', 53: 'Thriller', 10752: 'Guerra', 37: 'Faroeste',
};

function SearchResultItem({ item, onPress }: { item: TMDBMedia; onPress: () => void }) {
  const isMovie = item.media_type === 'movie';
  const title = isMovie ? item.title : item.name;
  const date = isMovie ? item.release_date : item.first_air_date;
  const year = date ? new Date(date).getFullYear() : '—';
  const genres = item.genre_ids.slice(0, 3).map(id => GENRE_MAP[id]).filter(Boolean).join(' • ');
  const posterUrl = item.poster_path ? tmdb.getImageUrl(item.poster_path, 'w185') : null;

  return (
    <TouchableOpacity onPress={onPress} style={styles.resultItem} activeOpacity={0.8}>
      <View style={styles.posterWrapper}>
        {posterUrl ? (
          <Image source={{ uri: posterUrl }} style={styles.poster} resizeMode="cover" />
        ) : (
          <View style={[styles.poster, styles.posterPlaceholder]}>
            <Film style={{ width: 32, height: 32, color: '#8A90A0' } as any} />
          </View>
        )}
        <View style={styles.mediaBadge}>
          <UIText style={[styles.badgeText, { fontSize: 12, fontWeight: '500' }]}>
            {isMovie ? 'Filme' : 'Série'}
          </UIText>
        </View>
      </View>
      <View style={[styles.info, { flex: 1 }]}>
        <UIText style={[styles.title, { fontSize: 16, fontWeight: '600', color: '#373F51' }]} numberOfLines={2}>
          {title}
        </UIText>
        <View style={styles.meta}>
          <UIText style={[styles.year, { fontSize: 14, color: '#646B7D', fontWeight: '500' }]}>
            {year}
          </UIText>
          {genres && (
            <UIText style={[styles.genres, { fontSize: 14, color: '#646B7D' }]} numberOfLines={1}>
              {genres}
            </UIText>
          )}
        </View>
        {item.overview && (
          <UIText style={[styles.overview, { fontSize: 14, color: '#646B7D', lineHeight: 20 }]} numberOfLines={3}>
            {item.overview}
          </UIText>
        )}
      </View>
      <ChevronRight style={{ width: 20, height: 20, color: '#8A90A0', marginTop: 8 } as any} />
    </TouchableOpacity>
  );
}

function SearchSkeleton() {
  return (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3].map((_, i) => (
        <View key={i} style={styles.skeletonItem}>
          <Skeleton style={[styles.poster, styles.skeletonPoster]} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton style={styles.skeletonTitle} />
            <Skeleton style={styles.skeletonMeta} />
            <Skeleton style={styles.skeletonOverview} />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TMDBMedia[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const debouncedQuery = useDebounce(query, 300);

  useFocusEffect(
    useCallback(() => {
      const saved = JSON.parse(localStorage.getItem('cinefolify_recent_searches') || '[]');
      setRecentSearches(saved);
    }, [])
  );

  const handleSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const response = await tmdb.searchMulti(searchQuery);
      setResults(response.results.filter(r => r.media_type === 'movie' || r.media_type === 'tv'));

      const saved = JSON.parse(localStorage.getItem('cinefolify_recent_searches') || '[]');
      const updated = [searchQuery, ...saved.filter((s: string) => s !== searchQuery)].slice(0, 8);
      localStorage.setItem('cinefolify_recent_searches', JSON.stringify(updated));
      setRecentSearches(updated);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    handleSearch(debouncedQuery);
  }, [debouncedQuery, handleSearch]);

  const clearQuery = () => {
    setQuery('');
    setResults([]);
    Keyboard.dismiss();
  };

  const handleResultPress = (item: TMDBMedia) => {
    // Navigate to title detail with media type in params
    router.push({
      pathname: '/title/[id]',
      params: { id: `${item.media_type}-${item.id}` },
    });
  };

  if (!query && recentSearches.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Search style={{ width: 64, height: 64, color: '#8A90A0', opacity: 0.5, marginBottom: 16 } as any} />
        <UIText style={styles.emptyTitle}>
          Descubra filmes e séries
        </UIText>
        <UIText style={styles.emptyText}>
          Pesquise por título, ator ou diretor. Resultados do TMDB em tempo real.
        </UIText>
      </View>
    );
  }

  return (
    <Box className="flex-1 bg-bg p-4" style={{ flex: 1 }}>
      <View style={styles.searchBar}>
        <Search style={{ width: 20, height: 20, color: '#8A90A0', position: 'absolute', left: 16, top: '50%', marginTop: -10 } as any} />
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar filmes, séries, atores..."
          className="pl-10 pr-4 py-3 bg-bg-elevated border-border"
          onClear={clearQuery}
          autoFocus
        />
        {query && (
          <TouchableOpacity onPress={clearQuery} style={styles.clearBtn}>
            <X style={{ width: 20, height: 20, color: '#8A90A0' } as any} />
          </TouchableOpacity>
        )}
      </View>

      {recentSearches.length > 0 && !query && (
        <View style={styles.recentSection}>
          <View style={styles.recentHeader}>
            <UIText style={styles.recentTitle}>
              Pesquisas recentes
            </UIText>
            <TouchableOpacity onPress={() => {
              localStorage.removeItem('cinefolify_recent_searches');
              setRecentSearches([]);
            }}>
              <UIText style={styles.clearText}>Limpar</UIText>
            </TouchableOpacity>
          </View>
          <FlatList
            data={recentSearches}
            keyExtractor={item => item}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => {
                  setQuery(item);
                  handleSearch(item);
                }}
                style={styles.recentItem}
              >
                <Search style={{ width: 20, height: 20, color: '#8A90A0', marginRight: 12 } as any} />
                <UIText style={styles.recentItemText}>{item}</UIText>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {isSearching ? (
        <SearchSkeleton />
      ) : results.length === 0 && query ? (
        <View style={styles.emptyContainer}>
          <Film style={{ width: 64, height: 64, color: '#8A90A0', opacity: 0.5, marginBottom: 16 } as any} />
          <UIText style={styles.emptyTitle}>
            Nenhum resultado
          </UIText>
          <UIText style={styles.emptyText}>
            Tente buscar com termos diferentes ou verifique a ortografia.
          </UIText>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => `${item.media_type}-${item.id}`}
          renderItem={({ item }) => (
            <SearchResultItem item={item} onPress={() => handleResultPress(item)} />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
        />
      )}
    </Box>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    position: 'relative',
    marginBottom: 16,
  },
  clearBtn: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: [{ translateY: -12 }],
  },
  recentSection: {
    marginBottom: 24,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E3E6DA',
  },
  resultItem: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 8,
  },
  posterWrapper: {
    position: 'relative',
    width: 72,
    height: 108,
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
  mediaBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: 'rgba(28, 26, 24, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: '#F9FBF2',
  },
  info: {
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
  },
  title: {
    marginBottom: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  year: {
    fontWeight: '500',
  },
  genres: {
    flex: 1,
  },
  overview: {
    lineHeight: 20,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E3E6DA',
    marginLeft: 84,
  },
  listContent: {
    paddingBottom: 100,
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
    width: 72,
    height: 108,
    borderRadius: 8,
  },
  skeletonTitle: {
    height: 20,
    width: '60%',
    borderRadius: 4,
  },
  skeletonMeta: {
    height: 14,
    width: '40%',
    borderRadius: 4,
    marginTop: 8,
  },
  skeletonOverview: {
    height: 14,
    width: '80%',
    borderRadius: 4,
    marginTop: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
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
  recentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#646B7D',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  clearText: {
    fontSize: 14,
    color: '#CA460B',
  },
  recentItemText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    color: '#373F51',
    flex: 1,
  },
});