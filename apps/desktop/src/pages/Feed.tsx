import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Search, UserPlus, Users } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useFeed, useTMDBTrending, useUserTitles, type FeedScope } from '@cinefolify/core/hooks';
import { entryProgress, titleRouteId, type ListEntry } from '@cinefolify/core/utils';
import { FeedCard } from '@/components/cards';
import { Page, PageHeader, SectionTitle } from '@/components/layout';
import { Poster } from '@/components/media';
import { WhoToFollow } from '@/components/people';
import { Button, EmptyState, ErrorNote, ProgressBar, Segmented, Skeleton, Spinner } from '@/components/ui';
import { useMotionPresets } from '@/lib/motion';
import { displayNameOf, useMe } from '@/lib/session';
import { useInView, yearOf } from '@/lib/utils';

const SCOPE_KEY = 'cinefolify:feed-scope';

function readScope(): FeedScope {
  try {
    return localStorage.getItem(SCOPE_KEY) === 'everyone' ? 'everyone' : 'following';
  } catch {
    return 'following';
  }
}

export default function FeedPage() {
  const { userId, profile } = useMe();
  const [scope, setScopeState] = useState<FeedScope>(readScope);
  const setScope = (s: FeedScope) => {
    setScopeState(s);
    try {
      localStorage.setItem(SCOPE_KEY, s);
    } catch {
      // ignora
    }
  };
  const feed = useFeed(userId, scope);
  const { fetchNextPage } = feed;
  const items = feed.data?.pages.flat() ?? [];
  const { list, listItem, aside } = useMotionPresets();
  const sentinel = useInView<HTMLDivElement>(() => {
    if (feed.hasNextPage && !feed.isFetchingNextPage && !feed.isFetchNextPageError) feed.fetchNextPage();
  }, !!feed.hasNextPage);

  const firstName = displayNameOf(profile).split(' ')[0];
  const today = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR });

  return (
    <Page wide>
      <PageHeader
        overline={today}
        title={`Oi, ${firstName}.`}
        description={scope === 'following' ? 'O que as pessoas que você segue andam vendo e escrevendo.' : 'Tudo que a comunidade publicou, do mais novo para o mais antigo.'}
        actions={
          <Segmented
            label="Origem do feed"
            value={scope}
            onChange={setScope}
            options={[
              { value: 'following', label: 'Seguindo' },
              { value: 'everyone', label: 'Comunidade' },
            ]}
          />
        }
      />

      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-label="Publicações" className="min-w-0 max-w-[720px]">
          {feed.isLoading ? (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-2xl border border-border bg-bg-elevated p-5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-3 w-40" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <div className="mt-4 flex gap-4">
                    <Skeleton className="h-[108px] w-[72px]" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-5/6" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : feed.error ? (
            <ErrorNote error={feed.error} onRetry={() => feed.refetch()} />
          ) : items.length === 0 ? (
            scope === 'following' ? (
              <EmptyState
                title="Seu feed está quieto"
                art={<Users className="h-6 w-6 text-secondary" aria-hidden />}
                action={
                  <>
                    <Link to="/search?tipo=people" className="btn-primary h-10 px-4 text-body-sm">
                      <UserPlus className="h-4 w-4" aria-hidden />
                      Encontrar pessoas
                    </Link>
                    <Button variant="secondary" onClick={() => setScope('everyone')}>
                      Ver a comunidade
                    </Button>
                  </>
                }
              >
                Siga pessoas para ver as reviews e teorias delas aqui. Enquanto isso, a comunidade tem bastante coisa para ler.
              </EmptyState>
            ) : (
              <EmptyState
                title="Ninguém publicou nada ainda"
                action={
                  <Link to="/search" className="btn-primary h-10 px-4 text-body-sm">
                    <Search className="h-4 w-4" aria-hidden />
                    Buscar um título
                  </Link>
                }
              >
                Seja a primeira pessoa: busque algo que você viu e escreva uma review.
              </EmptyState>
            )
          ) : (
            <>
              <motion.ul variants={list} initial="hidden" animate="show" className="space-y-4">
                {items.map((item) => (
                  <motion.li key={`${item.type}-${item.id}`} variants={listItem}>
                    <FeedCard item={item} />
                  </motion.li>
                ))}
              </motion.ul>
              <div ref={sentinel} className="flex justify-center py-8">
                {feed.isFetchingNextPage ? (
                  <Spinner label="Carregando mais" />
                ) : feed.isFetchNextPageError ? (
                  <Button variant="secondary" size="sm" onClick={() => fetchNextPage()}>
                    Tentar carregar mais
                  </Button>
                ) : feed.hasNextPage ? (
                  <Button variant="ghost" size="sm" onClick={() => fetchNextPage()}>
                    Carregar mais
                  </Button>
                ) : (
                  <p className="text-caption text-fg-muted">Você chegou ao fim. Por enquanto.</p>
                )}
              </div>
            </>
          )}
        </section>

        <motion.aside {...aside} className="hidden space-y-10 xl:block">
          <div className="sticky top-10 space-y-10">
            <ContinueWatching userId={userId} />
            <WhoToFollow />
            <Trending />
          </div>
        </motion.aside>
      </div>
    </Page>
  );
}

function ContinueWatching({ userId }: { userId: string | null }) {
  const { data, isLoading } = useUserTitles(userId, 'watching');
  const entries = (data ?? []).filter((e) => e.titles).slice(0, 4);
  return (
    <section aria-labelledby="continue-title">
      <SectionTitle id="continue-title">Continue assistindo</SectionTitle>
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <p className="text-body-sm text-fg-muted">
          Nada em andamento. Marque um episódio na página de uma série e ela aparece aqui.
        </p>
      ) : (
        <ul className="space-y-3">
          {entries.map((e) => {
            const t = e.titles!;
            const pct = entryProgress(e as unknown as ListEntry);
            return (
              <li key={e.id}>
                <Link to={`/title/${titleRouteId(t.type, t.tmdb_id)}`} className="group flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-subtle">
                  <Poster path={t.poster_path} title={t.title} type={t.type} size="w92" className="w-11 shrink-0" rounded="rounded-md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body-sm font-medium text-fg group-hover:text-accent-text">{t.title}</p>
                    <ProgressBar value={pct} className="mt-2" label={`Progresso em ${t.title}`} />
                    <p className="mt-1 text-caption text-fg-muted tabular-nums">{Math.round(pct * 100)}% visto</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Trending() {
  const { data, isLoading } = useTMDBTrending('all', 'week');
  const items = (data?.results ?? []).filter((m) => m.media_type === 'movie' || m.media_type === 'tv').slice(0, 5);
  return (
    <section aria-labelledby="trending-title">
      <SectionTitle id="trending-title">Em alta na semana</SectionTitle>
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      ) : (
        <ol className="space-y-1">
          {items.map((m, i) => {
            const type = m.media_type as 'movie' | 'tv';
            const name = m.title ?? m.name ?? '';
            return (
              <li key={`${type}-${m.id}`}>
                <Link to={`/title/${titleRouteId(type, m.id)}`} className="group flex items-baseline gap-3 rounded-lg px-1.5 py-1.5 hover:bg-subtle">
                  <span className="w-5 shrink-0 font-display text-heading-sm font-bold text-accent-text tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-body-sm text-fg group-hover:underline">{name}</span>
                  <span className="text-caption text-fg-muted">{yearOf(m.release_date ?? m.first_air_date)}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
