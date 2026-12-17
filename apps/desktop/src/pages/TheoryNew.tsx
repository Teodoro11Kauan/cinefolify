import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { FileText, History, PenTool } from 'lucide-react';
import { useCreateTheory, useDraft, useTitle } from '@cinefolify/core/hooks';
import { parseTitleRouteId, titleRouteId } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { TitleStrip } from '@/components/cards';
import { EpisodeScopeField } from '@/components/EpisodeScope';
import { Page, PageHeader } from '@/components/layout';
import { MarkdownEditor } from '@/components/MarkdownEditor';
import { VisibilityPicker } from '@/components/social';
import { Button, EmptyState, ErrorNote, Field, Input, Skeleton } from '@/components/ui';
import { springs, useMotionPresets } from '@/lib/motion';
import { useMe } from '@/lib/session';
import { cn, relative, type Visibility } from '@/lib/utils';
import NotFoundPage from './NotFound';

interface TheoryDraft {
  name: string;
  type: 'canvas' | 'markdown';
  visibility: Visibility;
  markdown: string;
  // Opcionais: rascunhos antigos não têm
  season?: number | null;
  episode?: number | null;
}

const NAME_MAX = 120;

export default function TheoryNewPage() {
  const [params] = useSearchParams();
  const parsed = parseTitleRouteId(params.get('title'));
  if (!parsed) return <NotFoundPage message="Escolha um título antes de lançar uma teoria." />;
  return <NewTheory key={`${parsed.type}-${parsed.tmdbId}`} type={parsed.type} tmdbId={parsed.tmdbId} />;
}

function NewTheory({ type, tmdbId }: { type: 'movie' | 'tv'; tmdbId: number }) {
  const { userId } = useMe();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { reduced } = useMotionPresets();
  const titleQ = useTitle(type, tmdbId);
  const create = useCreateTheory();
  const routeId = titleRouteId(type, tmdbId);
  const draft = useDraft<TheoryDraft>(`theory:new:${routeId}`, { name: '', type: 'canvas', visibility: 'public', markdown: '' });
  const [errors, setErrors] = useState<{ name?: string; markdown?: string }>({});
  const title = titleQ.data;

  if (titleQ.isLoading || !draft.loaded) {
    return (
      <Page>
        <Skeleton className="mb-8 h-10 w-72" />
        <Skeleton className="h-64 w-full max-w-3xl rounded-2xl" />
      </Page>
    );
  }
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
        <EmptyState title="Não deu para preparar o título" action={<Link to={`/title/${routeId}`} className="btn-secondary h-10 px-4 text-body-sm">Voltar ao título</Link>}>
          Recarregue a página e tente de novo.
        </EmptyState>
      </Page>
    );
  }

  const v = draft.value;
  const set = <K extends keyof TheoryDraft>(k: K, value: TheoryDraft[K]) => draft.setValue((prev) => ({ ...prev, [k]: value }));

  const submit = () => {
    const next: typeof errors = {};
    if (v.name.trim().length < 3) next.name = 'Dê um nome com pelo menos 3 letras.';
    if (v.type === 'markdown' && v.markdown.trim().length < 3) next.markdown = 'Escreva a teoria antes de publicar.';
    setErrors(next);
    if (next.name || next.markdown || !userId) return;
    create.mutate(
      {
        user_id: userId,
        title_id: title.id!,
        name: v.name.trim(),
        type: v.type,
        visibility: v.visibility,
        season_number: type === 'tv' ? v.season ?? null : null,
        episode_number: type === 'tv' && v.season ? v.episode ?? null : null,
        markdown_content: v.type === 'markdown' ? v.markdown.trim() : null,
        canvas_json: null,
      },
      {
        onSuccess: async (row) => {
          await draft.clear();
          toast({ type: 'success', title: v.type === 'canvas' ? 'Quadro criado' : 'Teoria publicada', description: v.type === 'canvas' ? 'Tudo que você fizer é salvo sozinho.' : undefined });
          navigate(`/theory/${(row as { id: string }).id}`, { replace: true });
        },
        onError: (e) => toast({ type: 'error', title: 'Não deu para criar', description: e.message }),
      }
    );
  };

  const kinds = [
    { value: 'canvas' as const, icon: PenTool, title: 'Quadro', text: 'Ligue pistas, personagens e cenas num quadro livre, com setas e post-its.' },
    { value: 'markdown' as const, icon: FileText, title: 'Texto', text: 'Escreva com calma, com títulos, listas e spoilers escondidos.' },
  ];

  return (
    <Page wide>
      <PageHeader overline="Nova teoria" title="Qual é a sua teoria?" />
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <TitleStrip title={{ id: title.id, tmdb_id: tmdbId, title: title.title, poster_path: title.poster_path, type }} />
        {draft.savedAt && (
          <p className="flex items-center gap-1.5 text-caption text-fg-muted">
            <History className="h-3.5 w-3.5" aria-hidden />
            Rascunho salvo {relative(draft.savedAt.toISOString())}
          </p>
        )}
      </div>

      <div className="max-w-4xl space-y-8">
        <Field label="Nome da teoria" htmlFor="theory-name" error={errors.name} hint={`${v.name.length}/${NAME_MAX}`}>
          <Input
            id="theory-name"
            value={v.name}
            onChange={(e) => {
              set('name', e.target.value.slice(0, NAME_MAX));
              if (errors.name) setErrors((er) => ({ ...er, name: undefined }));
            }}
            placeholder="Ex.: O pião nunca caiu"
            invalid={!!errors.name}
            autoFocus
            className="font-display text-heading-md font-bold"
          />
        </Field>

        <fieldset>
          <legend className="mb-3 text-body-sm font-medium text-fg">Formato</legend>
          <div role="radiogroup" aria-label="Formato da teoria" className="grid gap-3 sm:grid-cols-2">
            {kinds.map((k, i) => {
              const active = v.type === k.value;
              const Icon = k.icon;
              return (
                <motion.button
                  key={k.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => set('type', k.value)}
                  initial={reduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...springs.gentle, delay: reduced ? 0 : i * 0.07 }}
                  className={cn(
                    'flex items-start gap-4 rounded-2xl border-2 p-5 text-left transition-colors',
                    active ? 'border-accent bg-accent-light' : 'border-border bg-bg-elevated hover:border-border-strong'
                  )}
                >
                  <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', active ? 'bg-accent text-accent-foreground' : 'bg-subtle text-fg-muted')}>
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-heading-sm text-fg">{k.title}</span>
                    <span className="mt-1 block text-body-sm text-fg-muted">{k.text}</span>
                  </span>
                </motion.button>
              );
            })}
          </div>
        </fieldset>

        {v.type === 'markdown' && (
          <div className="space-y-2">
            <MarkdownEditor
              label="Texto da teoria"
              value={v.markdown}
              onChange={(text) => {
                set('markdown', text);
                if (errors.markdown) setErrors((er) => ({ ...er, markdown: undefined }));
              }}
              placeholder="Comece pela pista que fez tudo clicar…"
              minHeight={360}
              invalid={!!errors.markdown}
              onSubmit={submit}
            />
            {errors.markdown && (
              <p role="alert" className="text-caption text-error">
                {errors.markdown}
              </p>
            )}
          </div>
        )}

        <EpisodeScopeField
          type={type}
          tmdbId={tmdbId}
          value={{ season: v.season ?? null, episode: v.episode ?? null }}
          onChange={(scope) => draft.setValue((prev) => ({ ...prev, ...scope }))}
        />

        <Field label="Quem pode ver">
          <div className="max-w-xl">
            <VisibilityPicker value={v.visibility} onChange={(vis) => set('visibility', vis)} />
          </div>
        </Field>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
          <Button size="lg" onClick={submit} loading={create.isPending}>
            {v.type === 'canvas' ? 'Criar quadro' : 'Publicar teoria'}
          </Button>
          {v.type === 'canvas' && <p className="text-body-sm text-fg-muted">O quadro abre em seguida e salva sozinho a cada pausa.</p>}
        </div>
      </div>
    </Page>
  );
}
