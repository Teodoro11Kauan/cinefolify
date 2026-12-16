import { useState } from 'react';
import { Eye, History } from 'lucide-react';
import { useDraft, useRatingCriteria } from '@cinefolify/core/hooks';
import { hasSpoilerMarkup, sortCriteria, weightedScore, type CriterionScore } from '@cinefolify/core/utils';
import { cn, relative, type Visibility } from '@/lib/utils';
import { displayNameOf, useMe } from '@/lib/session';
import { Dialog } from './Dialog';
import { MarkdownEditor } from './MarkdownEditor';
import { Markdown } from './Markdown';
import { CriteriaBreakdown, CriteriaPicker, RatingInput, ScoreBadge } from './Rating';
import { SpoilerGate, TitleStrip, episodeTag } from './cards';
import { UserAvatar } from './media';
import { VisibilityPicker } from './social';
import { Button, Field, Segmented, Select, Skeleton, Switch } from './ui';

export interface ReviewDraft {
  content: string;
  mode: 'overall' | 'criteria';
  rating: number | null;
  criteria: CriterionScore[];
  spoilers: boolean;
  visibility: Visibility;
  season: number | null;
  episode: number | null;
}

export const EMPTY_REVIEW: ReviewDraft = {
  content: '',
  mode: 'overall',
  rating: null,
  criteria: [],
  spoilers: false,
  visibility: 'public',
  season: null,
  episode: null,
};

export interface ReviewPayload {
  content: string;
  rating_overall: number;
  rating_criteria: CriterionScore[] | null;
  spoilers: boolean;
  visibility: Visibility;
  season_number: number | null;
  episode_number: number | null;
}

type TitleRef = { id?: number | null; tmdb_id: number; title: string; poster_path?: string | null; type: 'movie' | 'tv' };

/**
 * Formulário de review (nova ou edição) com rascunho automático.
 * `initial` só vale na montagem: monte depois que os dados chegarem.
 */
export function ReviewForm({
  title,
  seasons,
  initial,
  draftKey,
  submitLabel,
  busy,
  onSubmit,
}: {
  title: TitleRef;
  seasons: { season_number: number; episode_count: number }[];
  initial: ReviewDraft;
  draftKey: string;
  submitLabel: string;
  busy: boolean;
  onSubmit: (payload: ReviewPayload, clearDraft: () => Promise<void>) => void;
}) {
  const { userId, profile } = useMe();
  const draft = useDraft<ReviewDraft>(draftKey, initial);
  const criteriaQ = useRatingCriteria(userId);
  const criteria = sortCriteria(criteriaQ.data ?? []);
  const [errors, setErrors] = useState<{ content?: string; rating?: string }>({});
  const [previewOpen, setPreviewOpen] = useState(false);

  const v = draft.value;
  const set = <K extends keyof ReviewDraft>(key: K, value: ReviewDraft[K]) => draft.setValue((prev) => ({ ...prev, [key]: value }));
  const finalRating = v.mode === 'criteria' ? weightedScore(v.criteria) : v.rating;
  const realSeasons = seasons.filter((s) => s.season_number > 0);
  const episodeCount = realSeasons.find((s) => s.season_number === v.season)?.episode_count ?? 0;

  const validate = () => {
    const next: typeof errors = {};
    if (v.content.trim().length < 3) next.content = 'Escreva pelo menos uma frase.';
    if (finalRating == null) next.rating = v.mode === 'criteria' ? 'Dê nota a pelo menos um critério.' : 'Escolha uma nota de 0 a 10.';
    setErrors(next);
    return !next.content && !next.rating;
  };

  const submit = () => {
    if (!validate()) {
      setPreviewOpen(false);
      return;
    }
    onSubmit(
      {
        content: v.content.trim(),
        rating_overall: finalRating!,
        rating_criteria: v.mode === 'criteria' && v.criteria.length ? v.criteria : null,
        spoilers: v.spoilers,
        visibility: v.visibility,
        season_number: title.type === 'tv' ? v.season : null,
        episode_number: title.type === 'tv' && v.season ? v.episode : null,
      },
      draft.clear
    );
  };

  const discardDraft = () => {
    draft.setValue(initial);
    draft.clear();
  };

  if (!draft.loaded) {
    return (
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Skeleton className="h-[420px] w-full rounded-2xl" />
        <Skeleton className="h-[420px] w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <TitleStrip title={title} />
        <p className="flex items-center gap-1.5 text-caption text-fg-muted" aria-live="polite">
          <History className="h-3.5 w-3.5" aria-hidden />
          {draft.savedAt ? `Rascunho salvo ${relative(draft.savedAt.toISOString())}` : 'O rascunho é salvo enquanto você escreve'}
        </p>
      </div>

      {draft.restored && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-warning/50 bg-warning-light px-4 py-3 text-body-sm text-fg">
          <span className="flex-1">Recuperamos o rascunho que você deixou aqui.</span>
          <button type="button" onClick={discardDraft} className="font-semibold underline underline-offset-4">
            Descartar e começar de novo
          </button>
        </div>
      )}

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-2">
          <MarkdownEditor
            label="Texto da review"
            value={v.content}
            onChange={(text) => {
              set('content', text);
              if (errors.content) setErrors((e) => ({ ...e, content: undefined }));
            }}
            placeholder="O que ficou com você depois dos créditos?"
            autoFocus
            minHeight={420}
            invalid={!!errors.content}
            onSubmit={() => setPreviewOpen(true)}
            submitHint="Ctrl+Enter abre a prévia"
          />
          {errors.content && (
            <p role="alert" className="text-caption text-error">
              {errors.content}
            </p>
          )}
        </div>

        <aside className="space-y-8 xl:sticky xl:top-8 xl:self-start">
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-heading-sm text-fg">Nota</h2>
              <Segmented
                size="sm"
                label="Como dar a nota"
                value={v.mode}
                onChange={(mode) => set('mode', mode)}
                options={[
                  { value: 'overall', label: 'Geral' },
                  { value: 'criteria', label: 'Critérios' },
                ]}
              />
            </div>
            {v.mode === 'overall' ? (
              <RatingInput
                value={v.rating}
                onChange={(r) => {
                  set('rating', r);
                  setErrors((e) => ({ ...e, rating: undefined }));
                }}
                label="De 0 a 10"
                invalid={!!errors.rating}
              />
            ) : (
              <CriteriaPicker
                criteria={criteria}
                value={v.criteria}
                onChange={(c) => {
                  set('criteria', c);
                  setErrors((e) => ({ ...e, rating: undefined }));
                }}
              />
            )}
            {errors.rating && (
              <p role="alert" className="text-caption text-error">
                {errors.rating}
              </p>
            )}
          </section>

          {title.type === 'tv' && realSeasons.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-heading-sm text-fg">Sobre qual parte?</h2>
              <div className="grid grid-cols-2 gap-2">
                <Select
                  aria-label="Temporada"
                  value={v.season ?? ''}
                  onChange={(e) => draft.setValue((prev) => ({ ...prev, season: e.target.value ? Number(e.target.value) : null, episode: null }))}
                >
                  <option value="">Série inteira</option>
                  {realSeasons.map((s) => (
                    <option key={s.season_number} value={s.season_number}>
                      Temporada {s.season_number}
                    </option>
                  ))}
                </Select>
                <Select aria-label="Episódio" value={v.episode ?? ''} disabled={!v.season} onChange={(e) => set('episode', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">{v.season ? 'Temporada toda' : 'Episódio'}</option>
                  {Array.from({ length: episodeCount }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      Episódio {n}
                    </option>
                  ))}
                </Select>
              </div>
            </section>
          )}

          <section className="space-y-3">
            <Switch
              checked={v.spoilers}
              onChange={(s) => set('spoilers', s)}
              label="Tem spoiler"
              description="A review aparece coberta até a pessoa pedir para ver."
            />
            {!v.spoilers && hasSpoilerMarkup(v.content) && (
              <p className="text-caption text-fg-muted">Os trechos entre ||barras|| já ficam escondidos.</p>
            )}
          </section>

          <Field label="Quem pode ver">
            <VisibilityPicker value={v.visibility} onChange={(vis) => set('visibility', vis)} />
          </Field>

          <div className="flex flex-col gap-2 border-t border-border pt-6">
            <Button size="lg" onClick={submit} loading={busy}>
              {submitLabel}
            </Button>
            <Button variant="ghost" icon={<Eye className="h-4 w-4" />} onClick={() => setPreviewOpen(true)}>
              Pré-visualizar
            </Button>
          </div>
        </aside>
      </div>

      <Dialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Assim a review vai aparecer"
        size="xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPreviewOpen(false)}>
              Continuar editando
            </Button>
            <Button onClick={submit} loading={busy}>
              {submitLabel}
            </Button>
          </>
        }
      >
        <article className="rounded-2xl border border-border bg-bg p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <UserAvatar src={profile?.avatar_url} name={displayNameOf(profile)} size={38} />
              <div className="leading-tight">
                <p className="text-body-sm font-semibold text-fg">{displayNameOf(profile)}</p>
                <p className="text-caption text-fg-muted">
                  sobre {title.title}
                  {episodeTag(v.season, v.episode) ? ` · ${episodeTag(v.season, v.episode)}` : ''}
                </p>
              </div>
            </div>
            <ScoreBadge value={finalRating} />
          </div>
          <div className={cn('mt-5', !v.content.trim() && 'text-body-sm text-fg-muted')}>
            <SpoilerGate active={v.spoilers}>
              {v.content.trim() ? <Markdown source={v.content} /> : 'Sem texto ainda.'}
              {v.mode === 'criteria' && v.criteria.length > 0 && (
                <div className="mt-4 max-w-sm">
                  <CriteriaBreakdown scores={v.criteria} />
                </div>
              )}
            </SpoilerGate>
          </div>
        </article>
      </Dialog>
    </div>
  );
}
