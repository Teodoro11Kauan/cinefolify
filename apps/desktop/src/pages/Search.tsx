import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Clock, Film, Search as SearchIcon, Star, Tv, X } from 'lucide-react';
import { useDebounce, usePeopleSearch, useRecentSearches, useTMDBMultiSearch, useTMDBTrending, type TMDBMedia } from '@cinefolify/core/hooks';
import { titleRouteId } from '@cinefolify/core/utils';
import { Page, SectionTitle } from '@/components/layout';
import { Poster } from '@/components/media';
import { PeopleList, PeopleResults } from '@/components/people';
import { Badge, ErrorNote, Kbd, Segmented, Skeleton, Spinner } from '@/components/ui';
import { useMotionPresets } from '@/lib/motion';
import { useMe } from '@/lib/session';
import { FOCUS_SEARCH_EVENT } from '@/lib/shortcuts';
import { backdrop, cn, formatScore, yearOf } from '@/lib/utils';

type Filter = 'all' | 'movie' | 'tv' | 'people';

const nameOf = (m: TMDBMedia) => m.title ?? m.name ?? 'Sem título';
const routeOf = (m: TMDBMedia) => `/title/${titleRouteId(m.media_type as 'movie' | 'tv', m.id)}`;

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [filter, setFilter] = useState<Filter>((params.get('tipo') as Filter) || 'all');
  const debounced = useDebounce(query.trim(), 350);
  const { userId } = useMe();
  const onlyPeople = filter === 'people';
  const search = useTMDBMultiSearch(onlyPeople ? '' : debounced);
  const people = usePeopleSearch(onlyPeople || filter === 'all' ? debounced : '', userId);
  const trending = useTMDBTrending(filter === 'movie' || filter === 'tv' ? filter : 'all', 'week');
  const recents = useRecentSearches(8);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { headline, list, pop } = useMotionPresets();

  // "/" em qualquer tela foca aqui
  useEffect(() => {
    const focus = () => {
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener(FOCUS_SEARCH_EVENT, focus);
    return () => window.removeEventListener(FOCUS_SEARCH_EVENT, focus);
  }, []);

  // Mantém a busca na URL (voltar do título devolve os resultados)
  useEffect(() => {
    const next = new URLSearchParams();
    if (debounced) next.set('q', debounced);
    if (filter !== 'all') next.set('tipo', filter);
    setParams(next, { replace: true });
  }, [debounced, filter, setParams]);

  const results = useMemo(
    () => (search.data?.results ?? []).filter((m) => (m.media_type === 'movie' || m.media_type === 'tv') && (filter === 'all' || m.media_type === filter)),
    [search.data, filter]
  );
  // /trending/movie e /trending/tv podem vir sem media_type: completa pelo filtro
  const trendingItems = (trending.data?.results ?? [])
    .map((m) => (m.media_type ? m : { ...m, media_type: filter === 'tv' ? 'tv' : 'movie' } as TMDBMedia))
    .filter((m) => m.media_type === 'movie' || m.media_type === 'tv')
    .slice(0, 10);

  const open = (m: TMDBMedia) => {
    if (debounced.length >= 2) recents.add(debounced);
    navigate(routeOf(m));
  };

  const searching = debounced.length >= 2;
  const found = onlyPeople || filter === 'all' ? people.data ?? [] : [];
  const count = (onlyPeople ? 0 : results.length) + found.length;
  const loading = search.isLoading || people.isLoading;

  const openFirst = () => {
    if (!onlyPeople && results[0]) open(results[0]);
    else if (found[0]) navigate(`/u/${found[0].username}`);
  };

  return (
    <Page wide>
      <motion.div {...headline} className="max-w-3xl">
        <p className="overline mb-4">Buscar</p>
        <label htmlFor="search-input" className="sr-only">
          Buscar filmes, séries e pessoas
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-0 top-1/2 h-7 w-7 -translate-y-1/2 text-fg-subtle" aria-hidden />
          <input
            id="search-input"
            ref={inputRef}
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') openFirst();
              if (e.key === 'Escape') setQuery('');
            }}
            placeholder={onlyPeople ? 'Nome ou @usuário…' : 'Filme, série ou pessoa…'}
            autoComplete="off"
            className="w-full border-0 border-b-2 border-border bg-transparent py-3 pl-11 pr-24 font-display text-display-md font-bold text-fg placeholder:font-normal placeholder:text-fg-subtle focus:border-accent-text focus:outline-none"
          />
          <span className="absolute right-0 top-1/2 flex -translate-y-1/2 items-center gap-2">
            {(search.isFetching || people.isFetching) && searching && <Spinner label="Buscando" />}
            {query ? (
              <button type="button" onClick={() => setQuery('')} aria-label="Limpar busca" className="rounded-lg p-1.5 text-fg-muted hover:bg-subtle hover:text-fg">
                <X className="h-5 w-5" />
              </button>
            ) : (
              <Kbd>/</Kbd>
            )}
          </span>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Segmented
            label="Tipo"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Tudo' },
              { value: 'movie', label: 'Filmes' },
              { value: 'tv', label: 'Séries' },
              { value: 'people', label: 'Pessoas' },
            ]}
          />
          {searching && !loading && (
            <span className="text-body-sm text-fg-muted" aria-live="polite">
              {count} {count === 1 ? 'resultado' : 'resultados'}
            </span>
          )}
        </div>
      </motion.div>

      <div className="mt-12">
        {onlyPeople ? (
          <PeopleResults searching={searching} query={people} term={debounced} />
        ) : searching ? (
          loading ? (
            <ResultsSkeleton />
          ) : search.error ? (
            <ErrorNote error={search.error} onRetry={() => search.refetch()} />
          ) : count === 0 ? (
            <div className="max-w-md">
              <h2 className="text-heading-md text-fg">Nada com “{debounced}”</h2>
              <p className="mt-2 text-body-sm text-fg-muted">Confira a grafia ou tente o nome original.</p>
            </div>
          ) : (
            <>
              {found.length > 0 && (
                <section aria-labelledby="people-heading" className="mb-10 max-w-2xl">
                  <SectionTitle
                    id="people-heading"
                    aside={
                      found.length > 3 && (
                        <button type="button" onClick={() => setFilter('people')} className="text-caption text-fg-muted underline-offset-4 hover:text-fg hover:underline">
                          Ver todas
                        </button>
                      )
                    }
                  >
                    Pessoas
                  </SectionTitle>
                  <PeopleList people={found.slice(0, 3)} />
                </section>
              )}
              {results[0] && <Featured media={results[0]} onOpen={() => open(results[0])} />}
              {results.length > 1 && (
                <motion.ul variants={list} initial="hidden" animate="show" className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                  {results.slice(1).map((m) => (
                    <motion.li key={`${m.media_type}-${m.id}`} variants={pop}>
                      <ResultTile media={m} onOpen={() => open(m)} />
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </>
          )
        ) : (
          <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_280px]">
            <section aria-labelledby="trending-heading">
              <SectionTitle id="trending-heading">Em alta esta semana</SectionTitle>
              {trending.isLoading ? (
                <ResultsSkeleton />
              ) : trendingItems.length ? (
                <>
                  <Featured media={trendingItems[0]} onOpen={() => navigate(routeOf(trendingItems[0]))} rank={1} />
                  <ol className="mt-8 grid gap-x-8 gap-y-1 md:grid-cols-2">
                    {trendingItems.slice(1).map((m, i) => (
                      <li key={`${m.media_type}-${m.id}`}>
                        <Link to={routeOf(m)} className="group flex items-center gap-4 rounded-xl p-2 transition-colors hover:bg-subtle">
                          <span className="w-8 shrink-0 text-right font-display text-heading-lg font-bold text-accent-text tabular-nums">{i + 2}</span>
                          <Poster path={m.poster_path} title={nameOf(m)} type={m.media_type === 'tv' ? 'tv' : 'movie'} size="w92" className="w-10 shrink-0" rounded="rounded-md" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-body-sm font-medium text-fg group-hover:underline">{nameOf(m)}</span>
                            <span className="text-caption text-fg-muted">
                              {m.media_type === 'tv' ? 'Série' : 'Filme'} · {yearOf(m.release_date ?? m.first_air_date) || 'sem data'}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className="text-body-sm text-fg-muted">Não deu para carregar os destaques agora.</p>
              )}
            </section>

            <aside aria-labelledby="recent-heading">
              <SectionTitle
                id="recent-heading"
                aside={
                  recents.items.length > 0 && (
                    <button type="button" onClick={recents.clear} className="text-caption text-fg-muted underline-offset-4 hover:text-fg hover:underline">
                      Limpar
                    </button>
                  )
                }
              >
                Buscas recentes
              </SectionTitle>
              {recents.items.length === 0 ? (
                <p className="text-body-sm text-fg-muted">Suas últimas buscas aparecem aqui.</p>
              ) : (
                <ul className="space-y-1">
                  {recents.items.map((term) => (
                    <li key={term} className="group flex items-center gap-2 rounded-lg pr-1 hover:bg-subtle">
                      <button type="button" onClick={() => setQuery(term)} className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-2 text-left text-body-sm text-fg">
                        <Clock className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
                        <span className="truncate">{term}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => recents.remove(term)}
                        aria-label={`Remover “${term}” das recentes`}
                        className="rounded-md p-1 text-fg-subtle opacity-0 transition-opacity hover:text-fg focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
          </div>
        )}
      </div>
    </Page>
  );
}

function Featured({ media, onOpen, rank }: { media: TMDBMedia; onOpen: () => void; rank?: number }) {
  const { settle } = useMotionPresets();
  const img = backdrop(media.backdrop_path, 'w1280');
  const type = media.media_type === 'tv' ? 'tv' : 'movie';
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      {...settle}
      className="group relative flex w-full max-w-4xl overflow-hidden rounded-3xl bg-brand-carbon text-left shadow-medium"
    >
      {img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60 transition-transform duration-700 group-hover:scale-[1.03]" />}
      <span className="absolute inset-0 bg-gradient-to-r from-brand-carbon via-brand-carbon/80 to-transparent" aria-hidden />
      <span className="relative flex items-end gap-6 p-6 sm:p-8">
        <Poster path={media.poster_path} title={nameOf(media)} type={type} size="w342" className="w-28 shrink-0 shadow-strong sm:w-36" />
        <span className="min-w-0 pb-1 text-brand-ivory">
          <span className="flex flex-wrap items-center gap-2 text-caption font-semibold uppercase tracking-[0.14em] text-brand-ivory/80">
            {rank && <span className="rounded-md bg-accent px-1.5 py-0.5 text-brand-carbon">#{rank}</span>}
            {type === 'tv' ? <Tv className="h-3.5 w-3.5" aria-hidden /> : <Film className="h-3.5 w-3.5" aria-hidden />}
            {type === 'tv' ? 'Série' : 'Filme'} · {yearOf(media.release_date ?? media.first_air_date) || 'sem data'}
          </span>
          <span className="mt-2 block font-display text-display-md font-bold leading-tight">{nameOf(media)}</span>
          {media.overview && <span className="mt-3 line-clamp-3 block max-w-xl text-body-sm text-brand-ivory/85">{media.overview}</span>}
          {media.vote_count > 20 && (
            <span className="mt-3 inline-flex items-center gap-1 text-caption text-brand-ivory/80">
              <Star className="h-3.5 w-3.5 text-accent" fill="currentColor" aria-hidden />
              {formatScore(media.vote_average)} no TMDB
            </span>
          )}
        </span>
      </span>
    </motion.button>
  );
}

function ResultTile({ media, onOpen }: { media: TMDBMedia; onOpen: () => void }) {
  const type = media.media_type === 'tv' ? 'tv' : 'movie';
  return (
    <button type="button" onClick={onOpen} className="group block w-full text-left">
      <div className="overflow-hidden rounded-xl shadow-soft transition-shadow group-hover:shadow-medium">
        <Poster path={media.poster_path} title={nameOf(media)} type={type} size="w342" className="transition-transform duration-500 group-hover:scale-[1.04]" rounded="rounded-xl" />
      </div>
      <p className={cn('mt-3 line-clamp-2 text-body-sm font-medium text-fg group-hover:text-accent-text')}>{nameOf(media)}</p>
      <p className="mt-1 flex items-center gap-2 text-caption text-fg-muted">
        <Badge tone={type === 'tv' ? 'secondary' : 'neutral'} className="px-1.5 py-0">
          {type === 'tv' ? 'Série' : 'Filme'}
        </Badge>
        {yearOf(media.release_date ?? media.first_air_date)}
      </p>
    </button>
  );
}

function ResultsSkeleton() {
  return (
    <div>
      <Skeleton className="h-56 w-full max-w-4xl rounded-3xl" />
      <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[2/3] w-full rounded-xl" />
            <Skeleton className="mt-3 h-3 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
