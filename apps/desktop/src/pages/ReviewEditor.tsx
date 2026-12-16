import { useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useCreateReview, useReview, useTitle, useTMDBTVDetails, useUpdateReview } from '@cinefolify/core/hooks';
import { parseCriteriaScores, parseTitleRouteId, titleRouteId } from '@cinefolify/core/utils';
import type { Json } from '@cinefolify/core/db.types';
import { useToast } from '@cinefolify/ui';
import { Page, PageHeader } from '@/components/layout';
import { EMPTY_REVIEW, ReviewForm, type ReviewDraft, type ReviewPayload } from '@/components/ReviewForm';
import { EmptyState, ErrorNote, Skeleton } from '@/components/ui';
import { useMe } from '@/lib/session';
import NotFoundPage from './NotFound';

/** /review/new?title=tv-1399 e /review/:id/edit */
export default function ReviewEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  if (id) return <EditReview id={id} />;
  const parsed = parseTitleRouteId(params.get('title'));
  if (!parsed) return <NotFoundPage message="Escolha um título antes de escrever. Busque e use o botão Escrever review." />;
  return <NewReview key={`${parsed.type}-${parsed.tmdbId}`} type={parsed.type} tmdbId={parsed.tmdbId} />;
}

function EditorSkeleton() {
  return (
    <Page wide>
      <Skeleton className="mb-10 h-10 w-72" />
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Skeleton className="h-[420px] w-full rounded-2xl" />
        <Skeleton className="h-[420px] w-full rounded-2xl" />
      </div>
    </Page>
  );
}

function NewReview({ type, tmdbId }: { type: 'movie' | 'tv'; tmdbId: number }) {
  const { userId } = useMe();
  const navigate = useNavigate();
  const { toast } = useToast();
  const titleQ = useTitle(type, tmdbId);
  const tvQ = useTMDBTVDetails(type === 'tv' ? tmdbId : null);
  const create = useCreateReview();
  const title = titleQ.data;

  if (titleQ.isLoading) return <EditorSkeleton />;
  if (titleQ.error || !title) {
    return (
      <Page>
        <ErrorNote error={titleQ.error ?? new Error('Título não encontrado.')} onRetry={() => titleQ.refetch()} />
      </Page>
    );
  }
  if (!title.id) {
    return (
      <Page>
        <EmptyState title="Não deu para preparar o título" action={<Link to={`/title/${titleRouteId(type, tmdbId)}`} className="btn-secondary h-10 px-4 text-body-sm">Voltar ao título</Link>}>
          O título não foi salvo no banco, então a review não teria onde ficar. Recarregue a página e tente de novo.
        </EmptyState>
      </Page>
    );
  }

  const titleRef = { id: title.id, tmdb_id: tmdbId, title: title.title, poster_path: title.poster_path, type };

  const onSubmit = (p: ReviewPayload, clearDraft: () => Promise<void>) => {
    if (!userId) return;
    create.mutate(
      {
        user_id: userId,
        title_id: title.id!,
        content: p.content,
        rating_overall: p.rating_overall,
        rating_criteria: p.rating_criteria as unknown as Json,
        spoilers: p.spoilers,
        visibility: p.visibility,
        season_number: p.season_number,
        episode_number: p.episode_number,
      },
      {
        onSuccess: async (row) => {
          await clearDraft();
          toast({ type: 'success', title: 'Review publicada' });
          navigate(`/review/${(row as { id: string }).id}`, { replace: true });
        },
        onError: (e) => toast({ type: 'error', title: 'Não deu para publicar', description: e.message }),
      }
    );
  };

  return (
    <Page wide>
      <PageHeader overline="Nova review" title="O que você achou?" />
      <ReviewForm
        title={titleRef}
        seasons={tvQ.data?.seasons ?? []}
        initial={EMPTY_REVIEW}
        draftKey={`review:new:${titleRouteId(type, tmdbId)}`}
        submitLabel="Publicar"
        busy={create.isPending}
        onSubmit={onSubmit}
      />
    </Page>
  );
}

function EditReview({ id }: { id: string }) {
  const { userId } = useMe();
  const navigate = useNavigate();
  const { toast } = useToast();
  const reviewQ = useReview(id, userId);
  const review = reviewQ.data;
  const t = review?.titles ?? null;
  const tvQ = useTMDBTVDetails(t?.type === 'tv' ? t.tmdb_id : null);
  const update = useUpdateReview();

  const initial = useMemo<ReviewDraft | null>(() => {
    if (!review) return null;
    const criteria = parseCriteriaScores(review.rating_criteria);
    return {
      content: review.content ?? '',
      mode: criteria.length ? 'criteria' : 'overall',
      rating: review.rating_overall ?? null,
      criteria,
      spoilers: !!review.spoilers,
      visibility: review.visibility ?? 'public',
      season: review.season_number ?? null,
      episode: review.episode_number ?? null,
    };
  }, [review]);

  if (reviewQ.isLoading) return <EditorSkeleton />;
  if (reviewQ.error) {
    return (
      <Page>
        <ErrorNote error={reviewQ.error} onRetry={() => reviewQ.refetch()} />
      </Page>
    );
  }
  if (!review || !t || !initial) return <NotFoundPage message="Essa review não existe ou não está visível para você." />;
  if (review.user_id !== userId) return <NotFoundPage message="Só quem escreveu a review pode editar." />;

  const onSubmit = (p: ReviewPayload, clearDraft: () => Promise<void>) => {
    update.mutate(
      { id, ...p, rating_criteria: p.rating_criteria as unknown as Json },
      {
        onSuccess: async () => {
          await clearDraft();
          toast({ type: 'success', title: 'Review atualizada' });
          navigate(`/review/${id}`, { replace: true });
        },
        onError: (e) => toast({ type: 'error', title: 'Não deu para salvar', description: e.message }),
      }
    );
  };

  return (
    <Page wide>
      <PageHeader overline="Editando review" title="Ajuste o que quiser" />
      <ReviewForm
        title={{ id: t.id, tmdb_id: t.tmdb_id, title: t.title, poster_path: t.poster_path, type: t.type }}
        seasons={tvQ.data?.seasons ?? []}
        initial={initial}
        draftKey={`review:edit:${id}`}
        submitLabel="Salvar alterações"
        busy={update.isPending}
        onSubmit={onSubmit}
      />
    </Page>
  );
}
