import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useUserTitles, type UserTitleWithTitle } from '@cinefolify/core/hooks';
import {
  computeListStats,
  countActiveFilters,
  EMPTY_FILTERS,
  entryProgress,
  filterEntries,
  formatWatchTime,
  parseProgress,
  countWatched,
  SORT_LABEL,
  sortEntries,
  STATUS_LABEL,
  titleGenres,
  titleRouteId,
  titleYear,
  type ListEntry,
  type ListFilters,
  type ListSort,
  type ListStats,
} from '@cinefolify/core/utils';
import { Page, PageHeader, SectionTitle } from '@/components/layout';
import { ExportListButton, ImportListButton } from '@/components/ListTransfer';
import { Poster } from '@/components/media';
import { ScoreBadge } from '@/components/Rating';
import { Badge, Button, Chip, EmptyState, ErrorNote, Input, ProgressBar, Segmented, Select, Skeleton, Switch, Tabs } from '@/components/ui';
import { springs, useMotionPresets } from '@/lib/motion';
import { useMe } from '@/lib/session';
import { cn, formatScore, relative } from '@/lib/utils';

type Tab = 'watching' | 'watched' | 'interested' | 'all';
type Entry = UserTitleWithTitle & ListEntry;

const TABS: Tab[] = ['watching', 'watched', 'interested', 'all'];
const SORTS = Object.keys(SORT_LABEL) as ListSort[];

export default function ListsPage() {
  const { userId } = useMe();
  const q = useUserTitles(userId);
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.includes(params.get('aba') as Tab) ? (params.get('aba') as Tab) : 'watching';
  const sort: ListSort = SORTS.includes(params.get('ordem') as ListSort) ? (params.get('ordem') as ListSort) : 'activity';
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next, { replace: true });
  };

  const [filters, setFilters] = useState<ListFilters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const { list, listItem, aside, reduced } = useMotionPresets();

  const entries = useMemo(() => (q.data ?? []).filter((e) => e.titles) as Entry[], [q.data]);
  const stats = useMemo(() => computeListStats(entries), [entries]);
  const genres = useMemo(() => {
    const map = new Map<number, string>();
    for (const e of entries) for (const g of titleGenres(e.titles)) map.set(g.id, g.name);
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [entries]);
  const visible = useMemo(() => sortEntries(filterEntries(entries, { ...filters, status: tab }), sort), [entries, filters, tab, sort]);
  const activeFilters = countActiveFilters(filters);
  const counts: Record<Tab, number> = { ...stats.byStatus, all: stats.total };

  const patch = (p: Partial<ListFilters>) => setFilters((f) => ({ ...f, ...p }));

  return (
    <Page wide>
      <PageHeader
        overline="Listas"
        title="O que você viu e quer ver"
        actions={
          <>
            <ImportListButton variant="ghost" />
            <ExportListButton variant="secondary" />
          </>
        }
      />

      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0" aria-label="Títulos">
          <Tabs
            label="Status"
            value={tab}
            onChange={(v) => setParam('aba', v)}
            options={TABS.map((t) => ({ value: t, label: t === 'all' ? 'Todos' : t === 'watched' ? 'Assistidos' : STATUS_LABEL[t], count: counts[t] }))}
          />

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
              <Input
                type="search"
                value={filters.query ?? ''}
                onChange={(e) => patch({ query: e.target.value })}
                placeholder="Procurar na lista"
                aria-label="Procurar na lista"
                className="pl-9"
              />
            </div>
            <Button
              variant={showFilters || activeFilters ? 'secondary' : 'ghost'}
              onClick={() => setShowFilters((s) => !s)}
              aria-expanded={showFilters}
              aria-controls="list-filters"
              icon={<SlidersHorizontal className="h-4 w-4" />}
            >
              Filtros
              {activeFilters > 0 && <span className="rounded-full bg-accent px-1.5 text-caption font-bold text-accent-foreground">{activeFilters}</span>}
            </Button>
            <Select aria-label="Ordenar por" value={sort} onChange={(e) => setParam('ordem', e.target.value)} className="w-auto">
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {SORT_LABEL[s]}
                </option>
              ))}
            </Select>
          </div>

          <AnimatePresence initial={false}>
            {showFilters && (
              <motion.div
                id="list-filters"
                initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                animate={reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={springs.gentle}
                className="overflow-hidden"
              >
                <div className="mt-4 space-y-5 rounded-2xl border border-border bg-bg-elevated p-5">
                  <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                    <div className="space-y-1.5">
                      <span className="block text-caption font-medium text-fg-muted">Tipo</span>
                      <Segmented
                        size="sm"
                        label="Tipo"
                        value={filters.type ?? 'all'}
                        onChange={(type) => patch({ type })}
                        options={[
                          { value: 'all', label: 'Tudo' },
                          { value: 'movie', label: 'Filmes' },
                          { value: 'tv', label: 'Séries' },
                        ]}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <span className="block text-caption font-medium text-fg-muted">Ano</span>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          inputMode="numeric"
                          aria-label="Ano a partir de"
                          placeholder="de"
                          value={filters.yearFrom ?? ''}
                          onChange={(e) => patch({ yearFrom: e.target.value ? Number(e.target.value) : null })}
                          className="h-9 w-24 py-1"
                        />
                        <span className="text-fg-subtle">–</span>
                        <Input
                          type="number"
                          inputMode="numeric"
                          aria-label="Ano até"
                          placeholder="até"
                          value={filters.yearTo ?? ''}
                          onChange={(e) => patch({ yearTo: e.target.value ? Number(e.target.value) : null })}
                          className="h-9 w-24 py-1"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="block text-caption font-medium text-fg-muted">Minha nota</span>
                      <Select
                        aria-label="Nota mínima"
                        value={filters.minRating ?? ''}
                        onChange={(e) => patch({ minRating: e.target.value ? Number(e.target.value) : null })}
                        className="h-9 w-auto"
                      >
                        <option value="">Qualquer</option>
                        {[5, 6, 7, 8, 9].map((n) => (
                          <option key={n} value={n}>
                            {n} ou mais
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="min-w-[220px] flex-1">
                      <Switch
                        checked={!!filters.unwatchedOnly}
                        onChange={(unwatchedOnly) => patch({ unwatchedOnly })}
                        label="Só os não começados"
                        description="Quero ver e séries sem episódio marcado."
                      />
                    </div>
                  </div>
                  {genres.length > 0 && (
                    <div className="space-y-2">
                      <span className="block text-caption font-medium text-fg-muted">Gêneros</span>
                      <div className="flex flex-wrap gap-2">
                        {genres.map((g) => {
                          const on = filters.genreIds?.includes(g.id) ?? false;
                          return (
                            <Chip
                              key={g.id}
                              selected={on}
                              onClick={() => patch({ genreIds: on ? filters.genreIds!.filter((id) => id !== g.id) : [...(filters.genreIds ?? []), g.id] })}
                            >
                              {g.name}
                            </Chip>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {activeFilters > 0 && (
                    <Button variant="quiet" size="sm" icon={<X className="h-4 w-4" />} onClick={() => setFilters((f) => ({ ...EMPTY_FILTERS, query: f.query }))}>
                      Limpar filtros
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-6">
            {q.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }, (_, i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            ) : q.error ? (
              <ErrorNote error={q.error} onRetry={() => q.refetch()} />
            ) : entries.length === 0 ? (
              <EmptyState
                title="Sua lista está vazia"
                action={
                  <>
                    <Link to="/search" className="btn-primary h-10 px-4 text-body-sm">
                      <Search className="h-4 w-4" aria-hidden />
                      Buscar um título
                    </Link>
                    <ImportListButton variant="ghost" />
                  </>
                }
              >
                Busque um filme ou série e adicione com um clique. Já usa o app no celular? Exporte lá e importe aqui.
              </EmptyState>
            ) : visible.length === 0 ? (
              <EmptyState title="Nada por aqui com esses filtros">
                {activeFilters || filters.query ? (
                  <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="font-medium text-fg underline underline-offset-4">
                    Limpar busca e filtros
                  </button>
                ) : (
                  'Mude a aba para ver o resto da lista.'
                )}
              </EmptyState>
            ) : (
              <motion.ul key={`${tab}-${sort}`} variants={list} initial="hidden" animate="show" className="divide-y divide-border rounded-2xl border border-border bg-bg-elevated">
                {visible.map((e) => (
                  <motion.li key={e.id} variants={listItem}>
                    <EntryRow entry={e} showStatus={tab === 'all'} />
                  </motion.li>
                ))}
              </motion.ul>
            )}
            {visible.length > 0 && (
              <p className="mt-3 text-caption text-fg-muted">
                {visible.length} de {counts[tab]} {counts[tab] === 1 ? 'título' : 'títulos'}
              </p>
            )}
          </div>
        </section>

        <motion.aside {...aside} aria-label="Estatísticas" className="xl:sticky xl:top-8 xl:self-start">
          <StatsPanel stats={stats} loading={q.isLoading} />
        </motion.aside>
      </div>
    </Page>
  );
}

function EntryRow({ entry, showStatus }: { entry: Entry; showStatus: boolean }) {
  const t = entry.titles!;
  const year = titleYear(t);
  const pct = entryProgress(entry);
  const eps = t.type === 'tv' ? countWatched(parseProgress(entry.progress)) : 0;
  return (
    <Link to={`/title/${titleRouteId(t.type, t.tmdb_id)}`} className="group flex items-center gap-4 px-4 py-3 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-subtle">
      <Poster path={t.poster_path} title={t.title} type={t.type} size="w92" className="w-12 shrink-0" rounded="rounded-md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-body-md font-medium text-fg group-hover:text-accent-text">{t.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-caption text-fg-muted">
          <Badge tone={t.type === 'tv' ? 'secondary' : 'neutral'} className="px-1.5 py-0">
            {t.type === 'tv' ? 'Série' : 'Filme'}
          </Badge>
          {year && <span>{year}</span>}
          {showStatus && <span>· {STATUS_LABEL[entry.status]}</span>}
          <span>· mexido {relative(entry.updated_at)}</span>
        </p>
        {t.type === 'tv' && entry.status !== 'interested' && (
          <div className="mt-2 flex max-w-xs items-center gap-2">
            <ProgressBar value={pct} label={`Progresso em ${t.title}`} />
            <span className="shrink-0 text-caption text-fg-muted tabular-nums">
              {eps}
              {t.number_of_episodes ? `/${t.number_of_episodes}` : ''} ep.
            </span>
          </div>
        )}
      </div>
      {entry.rating_overall != null ? (
        <ScoreBadge value={entry.rating_overall} size="sm" />
      ) : (
        <span className={cn('text-caption text-fg-subtle', entry.status === 'interested' && 'hidden')}>sem nota</span>
      )}
    </Link>
  );
}

function StatsPanel({ stats, loading }: { stats: ListStats; loading: boolean }) {
  if (loading) return <Skeleton className="h-80 w-full rounded-2xl" />;
  const maxGenre = stats.topGenres[0]?.count ?? 1;
  const numbers = [
    { label: 'Tempo assistido', value: `${stats.estimated ? '≈ ' : ''}${formatWatchTime(stats.minutesWatched)}` },
    { label: 'Filmes vistos', value: String(stats.moviesWatched) },
    { label: 'Episódios vistos', value: String(stats.episodesWatched) },
    { label: 'Nota média', value: stats.averageRating != null ? formatScore(stats.averageRating) : '—', hint: stats.rated ? `${stats.rated} com nota` : undefined },
  ];
  return (
    <div className="space-y-8">
      <section>
        <SectionTitle>Seus números</SectionTitle>
        <dl className="divide-y divide-border border-y border-border">
          {numbers.map((n) => (
            <div key={n.label} className="flex items-baseline justify-between gap-3 py-3">
              <dt className="text-body-sm text-fg-muted">
                {n.label}
                {n.hint && <span className="block text-caption text-fg-subtle">{n.hint}</span>}
              </dt>
              <dd className="font-display text-heading-lg font-bold tabular-nums text-fg">{n.value}</dd>
            </div>
          ))}
        </dl>
        {stats.estimated && <p className="mt-2 text-caption text-fg-muted">≈ alguns títulos sem duração no TMDB entram pela média.</p>}
      </section>

      {stats.topGenres.length > 0 && (
        <section>
          <SectionTitle>Gêneros que mais aparecem</SectionTitle>
          <ul className="space-y-2.5">
            {stats.topGenres.map((g) => (
              <li key={g.id} className="text-body-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-fg">{g.name}</span>
                  <span className="text-fg-muted tabular-nums">{g.count}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-subtle">
                  <div className="h-full rounded-full bg-secondary" style={{ width: `${(g.count / maxGenre) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {stats.favoriteYear && (
        <p className="rounded-2xl bg-subtle p-4 text-body-sm text-fg">
          Seu ano favorito parece ser <strong className="font-display text-heading-sm">{stats.favoriteYear.year}</strong>, com {stats.favoriteYear.count}{' '}
          {stats.favoriteYear.count === 1 ? 'título' : 'títulos'}.
        </p>
      )}
    </div>
  );
}
