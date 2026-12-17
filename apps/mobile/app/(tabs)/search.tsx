import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Keyboard, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useDebounce, usePeopleSearch, useRecentSearches, useTMDBMultiSearch, useTMDBTrending, type TMDBMedia } from '@cinefolify/core/hooks';
import { cn, titleRouteId } from '@cinefolify/core/utils';
import { Segmented, Skeleton, Text, useThemeColors } from '@cinefolify/ui';
import { Poster } from '../../src/components/Poster';
import { PeopleList, PeopleResults } from '../../src/components/People';
import { EmptyState, Enter } from '../../src/components/bits';
import { useMe } from '../../src/lib/session';

type Kind = 'all' | 'movie' | 'tv' | 'people';

const nameOf = (m: TMDBMedia) => m.title || m.name || '';
const yearOf = (m: TMDBMedia) => (m.release_date || m.first_air_date || '').slice(0, 4);

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const inputRef = useRef<TextInput>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const debounced = useDebounce(query.trim(), 350);
  const { userId } = useMe();
  // /search?tipo=people abre em Pessoas; `t` muda a cada toque, porque a aba fica montada
  const params = useLocalSearchParams<{ tipo?: string; t?: string }>();
  useEffect(() => {
    if (params.tipo === 'people') setKind('people');
  }, [params.tipo, params.t]);
  const onlyPeople = kind === 'people';
  const search = useTMDBMultiSearch(onlyPeople ? '' : debounced);
  const people = usePeopleSearch(onlyPeople || kind === 'all' ? debounced : '', userId);
  const found = kind === 'all' ? people.data ?? [] : [];
  const trending = useTMDBTrending(kind === 'movie' || kind === 'tv' ? kind : 'all', 'week');
  const recent = useRecentSearches();

  const searching = debounced.length >= 2;
  const results = useMemo(
    () =>
      (search.data?.results ?? []).filter(
        (r) => (r.media_type === 'movie' || r.media_type === 'tv') && (kind === 'all' || r.media_type === kind)
      ),
    [search.data, kind]
  );
  const trendingItems = useMemo(
    () =>
      (trending.data?.results ?? [])
        .map((r) => ({ ...r, media_type: r.media_type ?? (kind === 'tv' ? 'tv' : 'movie') }) as TMDBMedia)
        .filter((r) => r.media_type !== 'person' && r.poster_path)
        .slice(0, 18),
    [trending.data, kind]
  );

  const open = (m: TMDBMedia) => {
    if (searching) recent.add(debounced);
    Keyboard.dismiss();
    router.push(`/title/${titleRouteId(m.media_type as 'movie' | 'tv', m.id)}` as Href);
  };

  const gridWidth = (width - 40 - 24) / 3;

  return (
    <View className="flex-1 bg-bg">
      <View className="gap-4 px-5 pb-3" style={{ paddingTop: insets.top + 12 }}>
        <Text className="text-display-sm">Buscar</Text>
        <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-bg-elevated px-4">
          <Ionicons name="search" size={20} color={colors['fg-subtle']} />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder={onlyPeople ? 'Nome ou @usuário' : 'Filme, série ou pessoa'}
            placeholderTextColor={colors['fg-subtle']}
            returnKeyType="search"
            onSubmitEditing={() => recent.add(query)}
            autoCorrect={false}
            className="min-h-[50px] flex-1 text-body-md text-fg"
            style={{ fontFamily: 'Poppins_400Regular' }}
            accessibilityLabel="Buscar filme, série ou pessoa"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Limpar busca">
              <Ionicons name="close-circle" size={20} color={colors['fg-subtle']} />
            </Pressable>
          ) : null}
        </View>
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { value: 'all', label: 'Tudo' },
            { value: 'movie', label: 'Filmes' },
            { value: 'tv', label: 'Séries' },
            { value: 'people', label: 'Pessoas' },
          ]}
          accessibilityLabel="Tipo"
        />
      </View>

      {onlyPeople ? (
        <PeopleResults searching={searching} query={people} term={debounced} />
      ) : searching ? (
        <FlatList
          data={results}
          keyExtractor={(m) => `${m.media_type}-${m.id}`}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerClassName="px-5 pb-24"
          ItemSeparatorComponent={() => <View className="h-px bg-border-subtle" />}
          ListHeaderComponent={
            found.length > 0 ? (
              <View className="gap-1 pb-4">
                <View className="flex-row items-center justify-between">
                  <Text className="text-heading-sm">Pessoas</Text>
                  {found.length > 3 && (
                    <Pressable onPress={() => setKind('people')} hitSlop={8} accessibilityRole="button">
                      <Text className="text-caption font-semibold text-accent-text">Ver todas</Text>
                    </Pressable>
                  )}
                </View>
                <PeopleList people={found.slice(0, 3)} onOpen={Keyboard.dismiss} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            search.isLoading || people.isLoading ? (
              <View className="gap-3 pt-2">
                {[0, 1, 2, 3].map((i) => (
                  <View key={i} className="flex-row gap-3">
                    <Skeleton width={56} height={84} />
                    <View className="flex-1 gap-2 pt-2">
                      <Skeleton height={16} width="70%" />
                      <Skeleton height={12} width="40%" />
                    </View>
                  </View>
                ))}
              </View>
            ) : search.isError ? (
              <EmptyState icon="cloud-offline-outline" title="A busca falhou" description="Confira a conexão e tente de novo." />
            ) : found.length > 0 ? null : (
              <EmptyState icon="film-outline" title={`Nada para "${debounced}"`} description="Tente o título original ou menos palavras." />
            )
          }
          renderItem={({ item: m }) => (
            <Pressable onPress={() => open(m)} className="flex-row items-center gap-3 py-3 active:opacity-70" accessibilityRole="link" accessibilityLabel={`${nameOf(m)}, ${m.media_type === 'movie' ? 'filme' : 'série'}`}>
              <Poster path={m.poster_path} title={nameOf(m)} size="xs" rounded="rounded-lg" />
              <View className="flex-1 gap-0.5">
                <Text className="text-body-md font-semibold" numberOfLines={2}>
                  {nameOf(m)}
                </Text>
                <Text className="text-caption text-fg-muted">
                  {[m.media_type === 'movie' ? 'Filme' : 'Série', yearOf(m)].filter(Boolean).join(' · ')}
                  {m.vote_average ? `  ·  ★ ${m.vote_average.toFixed(1)}` : ''}
                </Text>
                {m.overview ? (
                  <Text className="text-caption text-fg-subtle" numberOfLines={2}>
                    {m.overview}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          )}
        />
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerClassName="gap-7 px-5 pb-24 pt-2">
          {recent.items.length > 0 && (
            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-heading-sm">Buscas recentes</Text>
                <Pressable onPress={recent.clear} hitSlop={8} accessibilityRole="button">
                  <Text className="text-caption font-semibold text-accent-text">Limpar</Text>
                </Pressable>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {recent.items.map((term) => (
                  <View key={term} className="flex-row items-center rounded-full border border-border bg-bg-elevated">
                    <Pressable onPress={() => setQuery(term)} className="py-2 pl-4 pr-1 active:opacity-60" accessibilityRole="button" accessibilityLabel={`Buscar ${term}`}>
                      <Text className="text-body-sm">{term}</Text>
                    </Pressable>
                    <Pressable onPress={() => recent.remove(term)} hitSlop={6} className="py-2 pl-1 pr-3" accessibilityRole="button" accessibilityLabel={`Tirar ${term} das recentes`}>
                      <Ionicons name="close" size={14} color={colors['fg-subtle']} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View className="gap-3">
            <Text className="text-heading-sm">Em alta na semana</Text>
            {trending.isLoading ? (
              <View className="flex-row flex-wrap gap-3">
                {Array.from({ length: 9 }, (_, i) => (
                  <Skeleton key={i} width={gridWidth} height={gridWidth * 1.5} />
                ))}
              </View>
            ) : trending.isError ? (
              <EmptyState icon="cloud-offline-outline" title="Não carregou os destaques" description="Confira a conexão." />
            ) : (
              <View className="flex-row flex-wrap gap-3">
                {trendingItems.map((m, i) => (
                  <Enter key={`${m.media_type}-${m.id}`} index={i}>
                    <Pressable onPress={() => open(m)} className={cn('gap-1 active:opacity-80')} style={{ width: gridWidth }} accessibilityRole="link" accessibilityLabel={nameOf(m)}>
                      <Poster path={m.poster_path} title={nameOf(m)} width={gridWidth} />
                      <Text className="text-caption" numberOfLines={1}>
                        {nameOf(m)}
                      </Text>
                    </Pressable>
                  </Enter>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
