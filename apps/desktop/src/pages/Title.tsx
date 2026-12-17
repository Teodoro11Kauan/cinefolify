import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bookmark, CheckCircle2, Clock, FileText, PenLine, PenTool, Plus, Star } from 'lucide-react';
import {
  useDeleteReview,
  useDeleteTheory,
  useReviews,
  useTheories,
  useTitle,
  useTMDBMovieDetails,
  useTMDBTVDetails,
  useUserTitle,
  type TMDBMovieDetails,
  type TMDBTVDetails,
} from '@cinefolify/core/hooks';
import { airedEpisodes, parseCriteriaScores, parseTitleRouteId, STATUS_LABEL, titleRouteId } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { ReviewItem, TheoryItem } from '@/components/cards';
import { ConfirmDialog } from '@/components/Dialog';
import { Page } from '@/components/layout';
import { Poster } from '@/components/media';
import { CriteriaBreakdown, ScoreBadge } from '@/components/Rating';
import { ListDialog } from '@/components/title/ListDialog';
import { Seasons } from '@/components/title/Seasons';
import { Button, EmptyState, ErrorNote, Select, Skeleton, Tabs } from '@/components/ui';
import { springs, useMotionPresets } from '@/lib/motion';
import { useMe } from '@/lib/session';
import { backdrop, cn, formatScore, profileImage, relative, runtimeLabel, yearOf } from '@/lib/utils';
import NotFoundPage from './NotFound';

type Tab = 'reviews' | 'theories';

export default function TitlePage() {
  const { id } = useParams();
  const parsed = parseTitleRouteId(id);
  if (!parsed) return <NotFoundPage message="Esse endereço de título não existe." />;
  return <TitleView key={`${parsed.type}-${parsed.tmdbId}`} type={parsed.type} tmdbId={parsed.tmdbId} />;
}

function TitleView({ type, tmdbId }: { type: 'movie' | 'tv'; tmdbId: number }) {
  const { userId } = useMe();
  const { toast } = useToast();
  const { settle, reduced } = useMotionPresets();
  const titleQ = useTitle(type, tmdbId);
  const movieQ = useTMDBMovieDetails(type === 'movie' ? tmdbId : null);
  const tvQ = useTMDBTVDetails(type === 'tv' ? tmdbId : null);
  const details: TMDBMovieDetails | TMDBTVDetails | undefined = type === 'movie' ? movieQ.data : tvQ.data;
  const row = titleQ.data ?? null;
  const titleId = row?.id ?? null;
  const entryQ = useUserTitle(userId, titleId);
  const entry = entryQ.data ?? null;
  const entryReady = !!titleId && entryQ.isSuccess;

  const [tab, setTab] = useState<Tab>('reviews');
  const [reviewSeason, setReviewSeason] = useState<number | undefined>(undefined);
  const reviews = useReviews(titleId, { currentUserId: userId, season: reviewSeason });
  const theories = useTheories(titleId, userId);
  const deleteReview = useDeleteReview();
  const deleteTheory = useDeleteTheory();
  const [toDelete, setToDelete] = useState<{ kind: 'review' | 'theory'; id: string } | null>(null);

  const [dialog, setDialog] = useState({ open: false, key: 0 });
  const openDialog = () => setDialog((d) => ({ open: true, key: d.key + 1 }));

  const name = details ? ('title' in details && details.title ? details.title : (details as TMDBTVDetails).name) : row?.title ?? '';
  const loading = (titleQ.isLoading || (type === 'movie' ? movieQ.isLoading : tvQ.isLoading)) && !details && !row;
  const error = !details && !row ? titleQ.error ?? movieQ.error ?? tvQ.error : null;

  const genres = details?.genres ?? (Array.isArray(row?.genres) ? (row!.genres as { id: number; name: string }[]) : []);
  const year = yearOf(type === 'movie' ? (details as TMDBMovieDetails | undefined)?.release_date ?? row?.release_date : (details as TMDBTVDetails | undefined)?.first_air_date ?? row?.first_air_date);
  const tv = type === 'tv' ? (details as TMDBTVDetails | undefined) : undefined;
  const movie = type === 'movie' ? (details as TMDBMovieDetails | undefined) : undefined;
  const runtime = movie?.runtime ?? row?.runtime ?? null;
  const seasonsCount = tv?.number_of_seasons ?? row?.number_of_seasons ?? null;
  const cast = (details?.credits?.cast ?? []).slice(0, 10);
  const directors = (movie?.credits?.crew ?? []).filter((p) => p.job === 'Director').map((p) => p.name);
  const routeId = titleRouteId(type, tmdbId);
  const titleRef = { id: titleId, tmdb_id: tmdbId, title: name, poster_path: details?.poster_path ?? row?.poster_path ?? null, type };
  const seasonOptions = useMemo(() => (tv?.seasons ?? []).filter((s) => s.season_number > 0), [tv?.seasons]);

  const aired = useMemo(() => (tv?.seasons ? airedEpisodes(tv.seasons, tv.last_episode_to_air) : undefined), [tv]);

  if (loading) return <TitleSkeleton />;
  if (error) {
    return (
      <Page>
        <ErrorNote error={error} onRetry={() => titleQ.refetch()} />
      </Page>
    );
  }

  const img = backdrop(details?.backdrop_path ?? row?.backdrop_path, 'w1280');
  const criteria = parseCriteriaScores(entry?.rating_criteria);
  const StatusIcon = entry?.status === 'watched' ? CheckCircle2 : entry?.status === 'watching' ? Clock : Bookmark;

  const confirmDelete = () => {
    if (!toDelete) return;
    const opts = {
      onSuccess: () => toast({ type: 'success' as const, title: toDelete.kind === 'review' ? 'Review apagada' : 'Teoria apagada' }),
      onError: (e: Error) => toast({ type: 'error' as const, title: 'Não deu para apagar', description: e.message }),
    };
    if (toDelete.kind === 'review') deleteReview.mutate(toDelete.id, opts);
    else deleteTheory.mutate(toDelete.id, opts);
    setToDelete(null);
  };

  return (
    <div>
      {/* Hero: fundo escuro fixo (texto claro em qualquer tema) */}
      <section className="relative overflow-hidden bg-brand-carbon text-brand-ivory">
        {img && (
          <motion.img
            src={img}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-top opacity-45"
            initial={reduced ? false : { scale: 1.06, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.45 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-carbon via-brand-carbon/85 to-brand-carbon/30" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-brand-carbon to-transparent" aria-hidden />

        <div className="relative grid max-w-[1180px] gap-8 px-6 pb-12 pt-14 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-12">
          <motion.div {...settle} className="w-40 lg:w-[220px]">
            <Poster path={titleRef.poster_path} title={name} type={type} size="w500" priority className="shadow-strong" rounded="rounded-2xl" />
          </motion.div>
          <div className="min-w-0 self-end">
            <p className="text-caption font-semibold uppercase tracking-[0.16em] text-brand-ivory/75">
              {type === 'tv' ? 'Série' : 'Filme'}
              {year && ` · ${year}`}
              {runtime ? ` · ${runtimeLabel(runtime)}` : ''}
              {seasonsCount ? ` · ${seasonsCount} ${seasonsCount === 1 ? 'temporada' : 'temporadas'}` : ''}
            </p>
            <motion.h1
              className="mt-3 font-display text-display-lg font-bold leading-[1.05]"
              initial={reduced ? false : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...springs.gentle, delay: 0.05 }}
            >
              {name}
            </motion.h1>
            {details?.tagline && <p className="mt-3 max-w-2xl text-body-lg italic text-brand-ivory/80">{details.tagline}</p>}
            {genres.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {genres.map((g) => (
                  <li key={g.id} className="rounded-full border border-brand-ivory/25 px-3 py-1 text-caption text-brand-ivory/90">
                    {g.name}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {!userId || !titleId ? (
                <p className="text-body-sm text-brand-ivory/80">Não deu para salvar o título no banco agora. Tente recarregar.</p>
              ) : entryQ.isLoading ? (
                <Skeleton className="h-11 w-48 bg-brand-ivory/10" />
              ) : entry ? (
                <button
                  type="button"
                  onClick={openDialog}
                  className="inline-flex h-11 items-center gap-2.5 rounded-xl bg-brand-ivory px-4 text-body-sm font-semibold text-brand-carbon transition-transform hover:bg-white active:scale-[0.97]"
                >
                  <StatusIcon className="h-4 w-4" aria-hidden />
                  {STATUS_LABEL[entry.status]}
                  {entry.rating_overall != null && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-caption font-bold text-brand-carbon">
                      <Star className="h-3 w-3" fill="currentColor" aria-hidden />
                      {formatScore(entry.rating_overall)}
                    </span>
                  )}
                  <span className="font-normal text-brand-carbon/70">· editar</span>
                </button>
              ) : (
                <Button size="lg" onClick={openDialog} icon={<Plus className="h-4 w-4" />}>
                  Adicionar à lista
                </Button>
              )}
              <Link
                to={`/review/new?title=${routeId}`}
                className="btn h-11 border border-brand-ivory/30 px-4 text-body-sm text-brand-ivory hover:bg-brand-ivory/10"
              >
                <PenLine className="h-4 w-4" aria-hidden />
                Escrever review
              </Link>
              <Link
                to={`/theory/new?title=${routeId}`}
                className="btn h-11 border border-brand-ivory/30 px-4 text-body-sm text-brand-ivory hover:bg-brand-ivory/10"
              >
                <PenTool className="h-4 w-4" aria-hidden />
                Nova teoria
              </Link>
              {details && details.vote_count > 20 && (
                <span className="ml-1 inline-flex items-center gap-1.5 text-body-sm text-brand-ivory/80" title="Média no TMDB">
                  <Star className="h-4 w-4 text-accent" fill="currentColor" aria-hidden />
                  {formatScore(details.vote_average)} <span className="text-caption">TMDB</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <Page className="pt-12">
        <div className="grid gap-14 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-14">
            {(details?.overview || row?.overview) && (
              <section aria-labelledby="overview-title" className="max-w-prose">
                <h2 id="overview-title" className="overline mb-3">
                  Sinopse
                </h2>
                <p className="text-body-lg leading-relaxed text-fg first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-[3.2rem] first-letter:font-bold first-letter:leading-[0.9] first-letter:text-accent-text">
                  {details?.overview || row?.overview}
                </p>
              </section>
            )}

            {type === 'tv' && tv?.seasons && (
              <Seasons
                tvId={tmdbId}
                seasons={tv.seasons}
                totalEpisodes={tv.number_of_episodes ?? null}
                userId={userId}
                titleId={titleId}
                entry={entry}
                entryReady={entryReady}
              />
            )}

            <section aria-label="Reviews e teorias" className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <Tabs
                  label="Conteúdo da comunidade"
                  value={tab}
                  onChange={setTab}
                  className="flex-1"
                  options={[
                    { value: 'reviews', label: 'Reviews', count: reviews.data?.length },
                    { value: 'theories', label: 'Teorias', count: theories.data?.length },
                  ]}
                />
                {tab === 'reviews' && type === 'tv' && seasonOptions.length > 1 && (
                  <Select
                    aria-label="Filtrar reviews por temporada"
                    value={reviewSeason ?? ''}
                    onChange={(e) => setReviewSeason(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-auto"
                  >
                    <option value="">Todas as temporadas</option>
                    {seasonOptions.map((s) => (
                      <option key={s.season_number} value={s.season_number}>
                        Temporada {s.season_number}
                      </option>
                    ))}
                  </Select>
                )}
              </div>

              {tab === 'reviews' ? (
                reviews.isLoading ? (
                  <ListSkeleton />
                ) : reviews.error ? (
                  <ErrorNote error={reviews.error} onRetry={() => reviews.refetch()} />
                ) : !reviews.data?.length ? (
                  <EmptyState
                    title="Ninguém escreveu sobre isso ainda"
                    action={
                      <Link to={`/review/new?title=${routeId}`} className="btn-primary h-10 px-4 text-body-sm">
                        <PenLine className="h-4 w-4" aria-hidden />
                        Escrever a primeira
                      </Link>
                    }
                  >
                    {reviewSeason ? 'Nenhuma review desta temporada.' : 'Sua review pode ser a primeira que alguém lê antes de dar o play.'}
                  </EmptyState>
                ) : (
                  <div>
                    {reviews.data.map((r) => (
                      <ReviewItem key={r.id} review={r} title={titleRef} isOwner={r.user_id === userId} onDelete={() => setToDelete({ kind: 'review', id: r.id })} />
                    ))}
                  </div>
                )
              ) : theories.isLoading ? (
                <ListSkeleton />
              ) : theories.error ? (
                <ErrorNote error={theories.error} onRetry={() => theories.refetch()} />
              ) : !theories.data?.length ? (
                <EmptyState
                  title="Nenhuma teoria por aqui"
                  art={<FileText className="h-6 w-6 text-secondary" aria-hidden />}
                  action={
                    <Link to={`/theory/new?title=${routeId}`} className="btn-primary h-10 px-4 text-body-sm">
                      <PenTool className="h-4 w-4" aria-hidden />
                      Lançar uma teoria
                    </Link>
                  }
                >
                  Tem uma explicação para aquele final? Monte um quadro com pistas e ligações, ou escreva em texto.
                </EmptyState>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {theories.data.map((t, i) => (
                    <TheoryItem key={t.id} index={i} theory={t} title={titleRef} isOwner={t.user_id === userId} onDelete={() => setToDelete({ kind: 'theory', id: t.id })} />
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-10">
            {entry && (
              <section aria-labelledby="mine-title" className="rounded-2xl border border-border bg-bg-elevated p-5">
                <div className="flex items-center justify-between">
                  <h2 id="mine-title" className="overline">
                    Na sua lista
                  </h2>
                  <button type="button" onClick={openDialog} className="text-caption font-medium text-fg underline underline-offset-4">
                    Editar
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <StatusIcon className="h-5 w-5 text-secondary" aria-hidden />
                  <span className="text-body-md font-semibold text-fg">{STATUS_LABEL[entry.status]}</span>
                  <ScoreBadge value={entry.rating_overall} size="sm" className="ml-auto" />
                </div>
                {criteria.length > 0 && (
                  <div className="mt-4">
                    <CriteriaBreakdown scores={criteria} />
                  </div>
                )}
                {entry.notes && <p className="mt-4 whitespace-pre-wrap border-l-2 border-border-strong pl-3 text-body-sm text-fg-muted">{entry.notes}</p>}
                <p className="mt-4 text-caption text-fg-muted">
                  {entry.finished_at ? `Terminou ${relative(entry.finished_at)}` : entry.started_at ? `Começou ${relative(entry.started_at)}` : `Adicionado ${relative(entry.created_at)}`}
                </p>
              </section>
            )}

            {directors.length > 0 && (
              <section>
                <h2 className="overline mb-2">Direção</h2>
                <p className="text-body-sm text-fg">{directors.join(', ')}</p>
              </section>
            )}

            {tv?.networks?.length ? (
              <section>
                <h2 className="overline mb-2">Onde passou</h2>
                <p className="text-body-sm text-fg">{tv.networks.map((n) => n.name).join(', ')}</p>
              </section>
            ) : null}

            {cast.length > 0 && (
              <section aria-labelledby="cast-title">
                <h2 id="cast-title" className="overline mb-3">
                  Elenco
                </h2>
                <ul className="space-y-2.5">
                  {cast.map((p) => {
                    const photo = profileImage(p.profile_path);
                    return (
                      <li key={`${p.id}-${p.character}`} className="flex items-center gap-3">
                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-subtle">
                          {photo && <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-body-sm font-medium text-fg">{p.name}</span>
                          {p.character && <span className="block truncate text-caption text-fg-muted">{p.character}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </Page>

      {userId && titleId && (
        <ListDialog
          key={dialog.key}
          open={dialog.open}
          onClose={() => setDialog((d) => ({ ...d, open: false }))}
          userId={userId}
          titleId={titleId}
          titleName={name}
          entry={entry}
          airedEpisodes={aired}
        />
      )}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        destructive
        title={toDelete?.kind === 'theory' ? 'Apagar teoria?' : 'Apagar review?'}
        description="Curtidas e comentários vão junto. Não dá para desfazer."
        confirmLabel="Apagar"
      />
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-6">
      {[0, 1].map((i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

function TitleSkeleton() {
  return (
    <div>
      <div className="bg-brand-carbon px-6 pb-12 pt-14 lg:px-12">
        <div className="flex gap-8">
          <Skeleton className={cn('aspect-[2/3] w-40 rounded-2xl bg-brand-ivory/10 lg:w-[220px]')} />
          <div className="flex-1 space-y-4 self-end">
            <Skeleton className="h-3 w-40 bg-brand-ivory/10" />
            <Skeleton className="h-10 w-2/3 bg-brand-ivory/10" />
            <Skeleton className="h-4 w-1/2 bg-brand-ivory/10" />
          </div>
        </div>
      </div>
      <Page>
        <div className="max-w-prose space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </Page>
    </div>
  );
}
