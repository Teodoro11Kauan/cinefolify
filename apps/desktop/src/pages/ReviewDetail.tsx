import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { useDeleteReview, useReview } from '@cinefolify/core/hooks';
import { parseCriteriaScores, titleRouteId } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { episodeTag, SpoilerGate, useSpoilerCover } from '@/components/cards';
import { Comments } from '@/components/Comments';
import { ConfirmDialog } from '@/components/Dialog';
import { Page } from '@/components/layout';
import { Markdown } from '@/components/Markdown';
import { Poster, UserAvatar } from '@/components/media';
import { CriteriaBreakdown, ScoreBadge, Stars } from '@/components/Rating';
import { LikeButton, ShareButton, VisibilityBadge } from '@/components/social';
import { Button, ErrorNote, Skeleton } from '@/components/ui';
import { useMotionPresets } from '@/lib/motion';
import { displayNameOf, useMe } from '@/lib/session';
import { backdrop, relative } from '@/lib/utils';
import NotFoundPage from './NotFound';

export default function ReviewDetailPage() {
  const { id = '' } = useParams();
  const { userId } = useMe();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const reviewQ = useReview(id, userId);
  const remove = useDeleteReview();
  const [confirm, setConfirm] = useState(false);
  const { headline, settle } = useMotionPresets();
  const review = reviewQ.data;
  const cover = useSpoilerCover(
    id,
    { kind: 'review', titleId: review?.title_id ?? 0, titleType: review?.titles?.type, season: review?.season_number, episode: review?.episode_number },
    review?.user_id ?? ''
  );

  // Link com #comentarios: rola até a conversa quando a review chega
  useEffect(() => {
    if (review && location.hash === '#comentarios') {
      requestAnimationFrame(() => document.getElementById('comentarios')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }, [review, location.hash]);

  if (reviewQ.isLoading) {
    return (
      <Page>
        <div className="max-w-3xl space-y-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </Page>
    );
  }
  if (reviewQ.error) {
    return (
      <Page>
        <ErrorNote error={reviewQ.error} onRetry={() => reviewQ.refetch()} />
      </Page>
    );
  }
  if (!review) return <NotFoundPage message="Essa review não existe ou não está visível para você." />;

  const t = review.titles;
  const isOwner = review.user_id === userId;
  const name = displayNameOf(review.user);
  const criteria = parseCriteriaScores(review.rating_criteria);
  const tag = episodeTag(review.season_number, review.episode_number);
  const img = t ? backdrop(t.backdrop_path, 'w1280') : null;

  const doDelete = () => {
    remove.mutate(review.id, {
      onSuccess: () => {
        toast({ type: 'success', title: 'Review apagada' });
        navigate(t ? `/title/${titleRouteId(t.type, t.tmdb_id)}` : '/', { replace: true });
      },
      onError: (e) => toast({ type: 'error', title: 'Não deu para apagar', description: e.message }),
    });
  };

  return (
    <div>
      {img && (
        <div className="relative h-48 overflow-hidden bg-brand-carbon" aria-hidden>
          <img src={img} alt="" className="h-full w-full object-cover opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-t from-bg to-transparent" />
        </div>
      )}
      <Page className={img ? '-mt-24 pt-0' : undefined}>
        <button type="button" onClick={() => navigate(-1)} className="relative mb-6 inline-flex items-center gap-1.5 text-body-sm text-fg-muted hover:text-fg">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Voltar
        </button>

        <div className="grid gap-12 lg:grid-cols-[160px_minmax(0,1fr)]">
          {t && (
            <motion.div {...settle} className="relative hidden lg:block">
              <Link to={`/title/${titleRouteId(t.type, t.tmdb_id)}`} aria-label={`Abrir ${t.title}`}>
                <Poster path={t.poster_path} title={t.title} type={t.type} size="w342" className="shadow-medium" />
              </Link>
            </motion.div>
          )}

          <article className="relative min-w-0 max-w-3xl">
            <motion.header {...headline}>
              <p className="overline">
                Review {tag ? `· ${tag}` : ''}
              </p>
              {t && (
                <h1 className="mt-2 text-display-md font-bold text-fg">
                  <Link to={`/title/${titleRouteId(t.type, t.tmdb_id)}`} className="hover:text-accent-text">
                    {t.title}
                  </Link>
                </h1>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link to={review.user?.username ? `/u/${review.user.username}` : '#'} className="flex items-center gap-3">
                  <UserAvatar src={review.user?.avatar_url} name={name} size={40} />
                  <span className="leading-tight">
                    <span className="block text-body-sm font-semibold text-fg">{name}</span>
                    <span className="text-caption text-fg-muted">
                      {relative(review.created_at)}
                      {review.edited_at ? ' · editada' : ''}
                    </span>
                  </span>
                </Link>
                <VisibilityBadge value={review.visibility} />
                <span className="ml-auto flex items-center gap-3">
                  <Stars value={review.rating_overall} size={16} />
                  <ScoreBadge value={review.rating_overall} size="lg" />
                </span>
              </div>
            </motion.header>

            <div className="mt-10">
              <SpoilerGate id={review.id} active={!!review.spoilers || cover.hidden} message={cover.message}>
                <Markdown source={review.content} className="text-body-lg" />
                {criteria.length > 0 && (
                  <section className="mt-10 max-w-md rounded-2xl bg-subtle p-5">
                    <h2 className="overline mb-4">Por critério</h2>
                    <CriteriaBreakdown scores={criteria} />
                  </section>
                )}
              </SpoilerGate>
            </div>

            <footer className="-ml-2 mt-10 flex flex-wrap items-center gap-1 border-y border-border py-3">
              <LikeButton target="review" id={review.id} liked={review.user_like} count={Number(review.likes_count ?? 0)} />
              {t && !cover.covered && (
                <ShareButton
                  data={{
                    kind: 'review',
                    titleName: t.title,
                    type: t.type,
                    tmdbId: t.tmdb_id,
                    author: review.user?.username,
                    rating: review.rating_overall,
                    body: review.content,
                    season: review.season_number,
                    episode: review.episode_number,
                  }}
                />
              )}
              {isOwner && (
                <span className="ml-auto flex items-center gap-2">
                  <Link to={`/review/${review.id}/edit`} className="btn-ghost h-8 px-3 text-body-sm">
                    <Pencil className="h-4 w-4" aria-hidden />
                    Editar
                  </Link>
                  <Button variant="quiet" size="sm" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm(true)}>
                    Apagar
                  </Button>
                </span>
              )}
            </footer>

            <div id="comentarios" className="scroll-mt-8 pt-10">
              {cover.covered ? (
                <p className="text-body-sm text-fg-muted">Os comentários aparecem junto com a review.</p>
              ) : (
                <Comments parent={{ kind: 'review', id: review.id }} ownerId={review.user_id} />
              )}
            </div>
          </article>
        </div>
      </Page>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={doDelete}
        loading={remove.isPending}
        destructive
        title="Apagar esta review?"
        description="Curtidas e comentários vão junto. Não dá para desfazer."
        confirmLabel="Apagar"
      />
    </div>
  );
}
