import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, CheckCheck, PlayCircle } from 'lucide-react';
import { useSetEpisodesWatched, useTMDBSeasonDetails, type UserTitleRow } from '@cinefolify/core/hooks';
import { isEpisodeWatched, nextEpisode, parseProgress, watchedInSeason } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { cn, relative, runtimeLabel } from '@/lib/utils';
import { springs, useMotionPresets } from '@/lib/motion';
import { formatDate } from '@cinefolify/core/utils';
import { Button, ProgressBar, Skeleton } from '../ui';

interface SeasonInfo {
  season_number: number;
  episode_count: number;
  name: string;
  air_date: string | null;
}

const isFuture = (date: string | null | undefined) => !!date && new Date(date).getTime() > Date.now();

/**
 * Temporadas e episódios com marcação. A marcação cria a entrada na lista
 * (Assistindo) e vira Assistido quando o total bate.
 */
export function Seasons({
  tvId,
  seasons,
  totalEpisodes,
  userId,
  titleId,
  entry,
  entryReady,
}: {
  tvId: number;
  seasons: SeasonInfo[];
  totalEpisodes: number | null;
  userId: string | null;
  titleId: number | null;
  entry: UserTitleRow | null;
  /** A entrada da lista já carregou (evita marcar em cima de um progresso desconhecido) */
  entryReady: boolean;
}) {
  const { toast } = useToast();
  const { reduced } = useMotionPresets();
  const real = useMemo(() => seasons.filter((s) => s.season_number > 0 && s.episode_count > 0).sort((a, b) => a.season_number - b.season_number), [seasons]);
  const progress = useMemo(() => parseProgress(entry?.progress), [entry?.progress]);
  const next = nextEpisode(progress, real);
  const [selected, setSelected] = useState<number>(() => next?.season ?? real[0]?.season_number ?? 1);
  // Quando a entrada da lista chega depois da tela, abre na temporada do próximo episódio
  const jumped = useRef(entryReady);
  useEffect(() => {
    if (jumped.current || !entryReady) return;
    jumped.current = true;
    if (next) setSelected(next.season);
  }, [entryReady, next]);
  const season = useTMDBSeasonDetails(tvId, selected);
  const nextSeason = useTMDBSeasonDetails(tvId, next?.season ?? null);
  const setEpisodes = useSetEpisodesWatched();
  const canEdit = !!userId && !!titleId && entryReady;

  const mark = (seasonNumber: number, episodes: number[], watched: boolean) => {
    if (!canEdit || !episodes.length) return;
    // mutateAsync: com cliques seguidos, o onError do mutate só avisa sobre o último
    setEpisodes
      .mutateAsync({ userId: userId!, titleId: titleId!, season: seasonNumber, episodes, watched, totalEpisodes })
      .catch((e: Error) => toast({ type: 'error', title: 'Não deu para marcar', description: e.message }));
  };

  if (!real.length) return null;

  const current = real.find((s) => s.season_number === selected) ?? real[0];
  const episodes = season.data?.episodes ?? [];
  const aired = episodes.filter((e) => !isFuture(e.air_date)).map((e) => e.episode_number);
  const seenHere = watchedInSeason(progress, current.season_number);
  const allSeen = aired.length > 0 && aired.every((n) => isEpisodeWatched(progress, current.season_number, n));
  const nextEp = next ? nextSeason.data?.episodes.find((e) => e.episode_number === next.episode) : undefined;

  return (
    <section aria-labelledby="seasons-title" className="space-y-6">
      <h2 id="seasons-title" className="flex items-center gap-3 text-heading-md text-fg">
        <span className="h-[3px] w-5 rounded-full bg-accent" aria-hidden />
        Temporadas
      </h2>

      {next ? (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-brand-charcoal p-5 text-brand-ivory">
          <PlayCircle className="h-8 w-8 shrink-0 text-accent" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-caption uppercase tracking-[0.14em] text-brand-ivory/75">Próximo episódio</p>
            <p className="mt-0.5 font-display text-heading-md font-bold">
              T{next.season}E{next.episode}
              {nextEp?.name && <span className="font-body text-body-md font-normal text-brand-ivory/85"> · {nextEp.name}</span>}
            </p>
            {nextEp?.air_date && isFuture(nextEp.air_date) && <p className="text-caption text-brand-ivory/75">Sai {relative(nextEp.air_date)}</p>}
          </div>
          <Button
            onClick={() => mark(next.season, [next.episode], true)}
            disabled={!canEdit || (nextEp ? isFuture(nextEp.air_date) : false)}
            icon={<Check className="h-4 w-4" />}
          >
            Marcar como visto
          </Button>
        </div>
      ) : progress && Object.keys(progress.watched).length > 0 ? (
        <p className="rounded-2xl bg-secondary-light px-5 py-4 text-body-sm text-fg">Em dia com a série. Quando sair episódio novo, ele aparece aqui.</p>
      ) : null}

      {!userId || !titleId ? (
        <p className="text-caption text-fg-muted">Não deu para salvar este título agora, então a marcação de episódios está desligada.</p>
      ) : null}

      <div role="tablist" aria-label="Temporadas" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {real.map((s) => {
          const seen = watchedInSeason(progress, s.season_number);
          const done = seen >= s.episode_count;
          const active = s.season_number === current.season_number;
          return (
            <button
              key={s.season_number}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelected(s.season_number)}
              className={cn(
                'flex shrink-0 flex-col items-start rounded-xl border px-3.5 py-2 text-left transition-colors',
                active ? 'border-fg bg-fg text-bg' : 'border-border bg-bg-elevated text-fg hover:border-border-strong'
              )}
            >
              <span className="text-body-sm font-semibold">T{s.season_number}</span>
              <span className={cn('flex items-center gap-1 text-caption tabular-nums', active ? 'text-bg/80' : 'text-fg-muted')}>
                {done && <CheckCheck className="h-3 w-3" aria-hidden />}
                {seen}/{s.episode_count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-border bg-bg-elevated">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h3 className="text-heading-sm text-fg">{current.name || `Temporada ${current.season_number}`}</h3>
            <p className="text-caption text-fg-muted">
              {current.air_date ? `${current.air_date.slice(0, 4)} · ` : ''}
              {seenHere} de {current.episode_count} vistos
            </p>
          </div>
          <Button
            size="sm"
            variant={allSeen ? 'ghost' : 'secondary'}
            disabled={!canEdit || !aired.length || season.isLoading}
            onClick={() => mark(current.season_number, aired, !allSeen)}
            icon={<CheckCheck className="h-4 w-4" />}
          >
            {allSeen ? 'Desmarcar temporada' : 'Marcar temporada'}
          </Button>
          <ProgressBar value={current.episode_count ? seenHere / current.episode_count : 0} label={`Progresso na temporada ${current.season_number}`} />
        </div>

        {season.isLoading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : season.error ? (
          <p className="p-5 text-body-sm text-fg-muted">Não deu para carregar os episódios desta temporada.</p>
        ) : (
          <ol className="divide-y divide-border">
            {episodes.map((ep) => {
              const watched = isEpisodeWatched(progress, ep.season_number, ep.episode_number);
              const future = isFuture(ep.air_date);
              return (
                <li key={ep.id} className={cn('flex items-center gap-4 px-5 py-3', future && 'opacity-60')}>
                  <button
                    type="button"
                    onClick={() => mark(ep.season_number, [ep.episode_number], !watched)}
                    disabled={!canEdit || future}
                    aria-pressed={watched}
                    aria-label={`${watched ? 'Desmarcar' : 'Marcar'} episódio ${ep.episode_number}${ep.name ? `, ${ep.name}` : ''}`}
                    className={cn(
                      'relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                      watched ? 'border-accent bg-accent text-accent-foreground' : 'border-border-strong text-transparent hover:border-accent-text'
                    )}
                  >
                    <AnimatePresence initial={false}>
                      {watched && (
                        <motion.span
                          initial={reduced ? false : { scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={reduced ? undefined : { scale: 0.4, opacity: 0 }}
                          transition={springs.snappy}
                        >
                          <Check className="h-4 w-4" strokeWidth={3} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                  <span className="w-8 shrink-0 text-caption font-semibold text-fg-muted tabular-nums">E{ep.episode_number}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate text-body-sm', watched ? 'text-fg-muted' : 'text-fg')}>{ep.name || `Episódio ${ep.episode_number}`}</span>
                    <span className="text-caption text-fg-muted">
                      {future ? `Sai em ${formatDate(ep.air_date!)}` : ep.air_date ? formatDate(ep.air_date) : 'Sem data'}
                      {ep.runtime ? ` · ${runtimeLabel(ep.runtime)}` : ''}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
