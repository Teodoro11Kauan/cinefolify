import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Switch, TextInput, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useUserTitles, type UserTitleWithTitle } from '@cinefolify/core/hooks';
import {
  EMPTY_FILTERS,
  SORT_LABEL,
  STATUS_LABEL,
  cn,
  computeListStats,
  countActiveFilters,
  entryProgress,
  filterEntries,
  formatWatchTime,
  sortEntries,
  titleGenres,
  titleRouteId,
  titleYear,
  type ListEntry,
  type ListFilters,
  type ListSort,
  type ListStatus,
} from '@cinefolify/core/utils';
import { ActionSheet, Button, Modal, RatingStars, Segmented, Skeleton, Text, formatRating, useThemeColors } from '@cinefolify/ui';
import { Poster } from '../../src/components/Poster';
import { EmptyState, IconButton, ProgressBar } from '../../src/components/bits';
import { ListEntrySheet } from '../../src/components/ListEntrySheet';
import { useListTransfer } from '../../src/lib/listTransfer';
import { useMe } from '../../src/lib/session';

type Entry = UserTitleWithTitle & ListEntry;
type StatusTab = ListStatus | 'all';

const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: 'all', label: 'Tudo' },
  { value: 'watching', label: STATUS_LABEL.watching },
  { value: 'interested', label: STATUS_LABEL.interested },
  { value: 'watched', label: STATUS_LABEL.watched },
];

const MIN_RATINGS = [
  { value: '0', label: 'Qualquer' },
  { value: '6', label: '6+' },
  { value: '7', label: '7+' },
  { value: '8', label: '8+' },
  { value: '9', label: '9+' },
];

export default function ListsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colors = useThemeColors();
  const { userId } = useMe();
  const titles = useUserTitles(userId);
  const transfer = useListTransfer(userId);

  const [status, setStatus] = useState<StatusTab>('all');
  const [filters, setFilters] = useState<ListFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<ListSort>('activity');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [editing, setEditing] = useState<Entry | null>(null);

  const all = (titles.data ?? []) as Entry[];
  const counts = useMemo(() => {
    const c: Record<StatusTab, number> = { all: all.length, watching: 0, interested: 0, watched: 0 };
    for (const e of all) c[e.status]++;
    return c;
  }, [all]);
  const visible = useMemo(() => sortEntries(filterEntries(all, { ...filters, status }), sort), [all, filters, status, sort]);
  const stats = useMemo(() => computeListStats(all), [all]);
  const genreOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const e of all) for (const g of titleGenres(e.titles)) map.set(g.id, g.name);
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [all]);
  const activeFilters = countActiveFilters(filters);

  const header = (
    <View className="gap-4 pb-3" style={{ paddingTop: insets.top + 12 }}>
      <View className="flex-row items-center justify-between px-5">
        <Text className="text-display-sm">Listas</Text>
        <View className="flex-row">
          <IconButton icon={statsOpen ? 'stats-chart' : 'stats-chart-outline'} label="Números da lista" onPress={() => setStatsOpen((s) => !s)} />
          <IconButton icon="ellipsis-horizontal" label="Exportar ou importar" onPress={() => setMenuOpen(true)} />
        </View>
      </View>

      {statsOpen && all.length > 0 && (
        <View className="mx-5 gap-4 rounded-2xl bg-[#373F51] p-5">
          <View className="flex-row justify-between">
            <BigStat label="títulos" value={String(stats.total)} />
            <BigStat label={stats.estimated ? 'de tela (aprox.)' : 'de tela'} value={formatWatchTime(stats.minutesWatched)} />
            <BigStat label="nota média" value={stats.averageRating != null ? formatRating(stats.averageRating) : '—'} />
          </View>
          <Text className="text-body-sm text-[#F9FBF2]/80">
            {stats.moviesWatched} {stats.moviesWatched === 1 ? 'filme visto' : 'filmes vistos'} · {stats.episodesWatched} episódios
            {stats.topGenres.length ? ` · mais ${stats.topGenres[0].name.toLowerCase()}` : ''}
            {stats.favoriteYear ? ` · ano favorito ${stats.favoriteYear.year}` : ''}
          </Text>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-5">
        {STATUS_TABS.map((t) => {
          const on = status === t.value;
          return (
            <Pressable
              key={t.value}
              onPress={() => {
                Haptics.selectionAsync();
                setStatus(t.value);
              }}
              className={cn('min-h-[38px] flex-row items-center gap-1.5 rounded-full border px-4', on ? 'border-fg bg-fg' : 'border-border bg-bg-elevated')}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <Text className={cn('text-body-sm', on ? 'font-semibold text-bg' : 'text-fg')}>{t.label}</Text>
              <Text className={cn('text-caption', on ? 'text-bg/70' : 'text-fg-subtle')}>{counts[t.value]}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="flex-row items-center gap-2 px-5">
        <View className="flex-1 flex-row items-center gap-2 rounded-xl border border-border bg-bg-elevated px-3">
          <Ionicons name="search" size={17} color={colors['fg-subtle']} />
          <TextInput
            value={filters.query}
            onChangeText={(query) => setFilters((f) => ({ ...f, query }))}
            placeholder="Procurar na lista"
            placeholderTextColor={colors['fg-subtle']}
            className="min-h-[42px] flex-1 text-body-sm text-fg"
            style={{ fontFamily: 'Poppins_400Regular' }}
            accessibilityLabel="Procurar na lista"
          />
        </View>
        <Pressable
          onPress={() => setFiltersOpen(true)}
          className={cn('h-[42px] flex-row items-center gap-1 rounded-xl border px-3', activeFilters ? 'border-accent bg-accent-light' : 'border-border bg-bg-elevated')}
          accessibilityRole="button"
          accessibilityLabel={`Filtros${activeFilters ? `, ${activeFilters} ativos` : ''}`}
        >
          <Ionicons name="options-outline" size={18} color={activeFilters ? colors['accent-text'] : colors.fg} />
          {activeFilters ? <Text className="text-caption font-semibold text-accent-text">{activeFilters}</Text> : null}
        </Pressable>
        <Pressable onPress={() => setSortOpen(true)} className="h-[42px] items-center justify-center rounded-xl border border-border bg-bg-elevated px-3" accessibilityRole="button" accessibilityLabel={`Ordenar: ${SORT_LABEL[sort]}`}>
          <Ionicons name="swap-vertical" size={18} color={colors.fg} />
        </Pressable>
      </View>
      {transfer.progress ? (
        <View className="mx-5 gap-1.5">
          <Text className="text-caption text-fg-muted">
            Importando {transfer.progress.done} de {transfer.progress.total}…
          </Text>
          <ProgressBar value={transfer.progress.done / Math.max(1, transfer.progress.total)} />
        </View>
      ) : null}
    </View>
  );

  const empty = titles.isLoading ? (
    <View className="gap-3 px-5">
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} height={92} />
      ))}
    </View>
  ) : titles.isError ? (
    <EmptyState icon="cloud-offline-outline" title="A lista não carregou" description={titles.error?.message} action={<Button onPress={() => titles.refetch()}>Tentar de novo</Button>} />
  ) : all.length === 0 ? (
    <EmptyState
      icon="albums-outline"
      title="Sua lista começa com um título."
      description="Busque um filme ou série e marque como Quero ver, Assistindo ou Assistido."
      action={<Button onPress={() => router.push('/search' as Href)}>Buscar</Button>}
    />
  ) : (
    <EmptyState
      icon="filter-outline"
      title="Nada com esses filtros."
      action={
        <Button
          variant="outline"
          onPress={() => {
            setFilters(EMPTY_FILTERS);
            setStatus('all');
          }}
        >
          Limpar filtros
        </Button>
      }
    />
  );

  return (
    <View className="flex-1 bg-bg">
      <FlatList
        data={visible}
        keyExtractor={(e) => e.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={titles.isRefetching} onRefresh={titles.refetch} tintColor="#F4743B" progressViewOffset={insets.top} />}
        renderItem={({ item }) => <EntryRow entry={item} onOpen={() => item.titles && router.push(`/title/${titleRouteId(item.titles.type, item.titles.tmdb_id)}` as Href)} onEdit={() => setEditing(item)} />}
      />

      <FiltersSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        onChange={setFilters}
        genres={genreOptions}
        resultCount={visible.length}
      />
      <ActionSheet
        visible={sortOpen}
        onClose={() => setSortOpen(false)}
        title="Ordenar por"
        options={(Object.keys(SORT_LABEL) as ListSort[]).map((s) => ({ label: `${s === sort ? '✓  ' : ''}${SORT_LABEL[s]}`, onPress: () => setSort(s) }))}
      />
      <ActionSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        options={[
          { label: 'Exportar lista (.json)', onPress: transfer.exportList },
          { label: 'Importar de um arquivo', onPress: transfer.importList },
        ]}
      />
      {userId && editing?.titles ? (
        <ListEntrySheet
          visible={!!editing}
          onClose={() => setEditing(null)}
          userId={userId}
          titleId={editing.title_id}
          titleName={editing.titles.title}
          entry={editing}
          isMovie={editing.titles.type === 'movie'}
        />
      ) : null}
    </View>
  );
}

function BigStat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text className="font-display text-heading-lg text-[#F9FBF2]">{value}</Text>
      <Text className="text-caption text-[#F9FBF2]/70">{label}</Text>
    </View>
  );
}

const STATUS_ICON: Record<ListStatus, keyof typeof Ionicons.glyphMap> = {
  interested: 'bookmark-outline',
  watching: 'play-circle-outline',
  watched: 'checkmark-circle-outline',
};

function EntryRow({ entry, onOpen, onEdit }: { entry: Entry; onOpen: () => void; onEdit: () => void }) {
  const colors = useThemeColors();
  const t = entry.titles;
  if (!t) return null;
  const year = titleYear(t);
  const progress = entryProgress(entry);
  const isSeries = t.type === 'tv';
  return (
    <Pressable
      onPress={onOpen}
      onLongPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onEdit();
      }}
      delayLongPress={300}
      className="flex-row items-center gap-4 px-5 py-2.5 active:bg-bg-subtle"
      accessibilityRole="link"
      accessibilityLabel={`${t.title}, ${STATUS_LABEL[entry.status]}`}
      accessibilityHint="Segure para editar status e nota"
    >
      <Poster path={t.poster_path} title={t.title} size="xs" rounded="rounded-lg" />
      <View className="flex-1 gap-1">
        <Text className="text-body-md font-semibold" numberOfLines={2}>
          {t.title}
        </Text>
        <Text className="text-caption text-fg-muted">{[isSeries ? 'Série' : 'Filme', year].filter(Boolean).join(' · ')}</Text>
        {isSeries && entry.status === 'watching' ? (
          <View className="flex-row items-center gap-2">
            <ProgressBar value={progress} className="flex-1" />
            <Text className="text-caption text-fg-muted">{Math.round(progress * 100)}%</Text>
          </View>
        ) : entry.rating_overall != null ? (
          <RatingStars rating={Number(entry.rating_overall)} size={13} showValue />
        ) : (
          <View className="flex-row items-center gap-1">
            <Ionicons name={STATUS_ICON[entry.status]} size={13} color={colors['fg-subtle']} />
            <Text className="text-caption text-fg-subtle">{STATUS_LABEL[entry.status]}</Text>
          </View>
        )}
      </View>
      <IconButton icon="ellipsis-vertical" label={`Editar ${t.title}`} size={18} onPress={onEdit} />
    </Pressable>
  );
}

function FiltersSheet({
  visible,
  onClose,
  filters,
  onChange,
  genres,
  resultCount,
}: {
  visible: boolean;
  onClose: () => void;
  filters: ListFilters;
  onChange: (f: ListFilters) => void;
  genres: { id: number; name: string }[];
  resultCount: number;
}) {
  const colors = useThemeColors();
  const set = (patch: Partial<ListFilters>) => onChange({ ...filters, ...patch });
  const years = [null, 2020, 2010, 2000, 1990, 1980] as const;
  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title="Filtros"
      footer={
        <>
          <Button variant="ghost" onPress={() => onChange({ ...EMPTY_FILTERS, query: filters.query })}>
            Limpar
          </Button>
          <Button className="flex-1" onPress={onClose}>
            {`Ver ${resultCount} ${resultCount === 1 ? 'título' : 'títulos'}`}
          </Button>
        </>
      }
    >
      <View className="gap-6">
        <View className="gap-2">
          <Text className="text-body-sm font-semibold">Tipo</Text>
          <Segmented
            value={filters.type ?? 'all'}
            onChange={(type) => set({ type })}
            options={[
              { value: 'all', label: 'Tudo' },
              { value: 'movie', label: 'Filmes' },
              { value: 'tv', label: 'Séries' },
            ]}
          />
        </View>

        <View className="gap-2">
          <Text className="text-body-sm font-semibold">Lançados a partir de</Text>
          <View className="flex-row flex-wrap gap-2">
            {years.map((y) => {
              const on = (filters.yearFrom ?? null) === y;
              return (
                <Pressable
                  key={String(y)}
                  onPress={() => set({ yearFrom: y, yearTo: null })}
                  className={cn('rounded-full border px-4 py-2', on ? 'border-accent bg-accent' : 'border-border bg-bg-elevated')}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                >
                  <Text className={cn('text-body-sm', on && 'font-semibold text-[#1B1B1E]')}>{y ? `${y}` : 'Qualquer ano'}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-body-sm font-semibold">Minha nota</Text>
          <Segmented value={String(filters.minRating ?? 0)} onChange={(v) => set({ minRating: v === '0' ? null : Number(v) })} options={MIN_RATINGS} />
        </View>

        {genres.length > 0 && (
          <View className="gap-2">
            <Text className="text-body-sm font-semibold">Gêneros</Text>
            <View className="flex-row flex-wrap gap-2">
              {genres.map((g) => {
                const on = filters.genreIds?.includes(g.id) ?? false;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => set({ genreIds: on ? filters.genreIds!.filter((x) => x !== g.id) : [...(filters.genreIds ?? []), g.id] })}
                    className={cn('rounded-full border px-3 py-1.5', on ? 'border-secondary bg-secondary-light' : 'border-border bg-bg-elevated')}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                  >
                    <Text className={cn('text-caption', on ? 'font-semibold text-secondary-text' : 'text-fg-muted')}>{g.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <Pressable onPress={() => set({ unwatchedOnly: !filters.unwatchedOnly })} className="flex-row items-center gap-3" accessibilityRole="switch" accessibilityState={{ checked: !!filters.unwatchedOnly }}>
          <View className="flex-1">
            <Text className="text-body-sm font-semibold">Só o que não comecei</Text>
            <Text className="text-caption text-fg-muted">Quero ver e séries sem episódio marcado</Text>
          </View>
          <Switch value={!!filters.unwatchedOnly} onValueChange={(v) => set({ unwatchedOnly: v })} trackColor={{ true: colors.accent, false: colors['border-strong'] }} thumbColor="#F9FBF2" />
        </Pressable>
      </View>
    </Modal>
  );
}
