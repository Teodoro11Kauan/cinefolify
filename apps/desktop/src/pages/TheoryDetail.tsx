import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  UploadCloud,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Pencil,
  PenTool,
  Trash2,
} from 'lucide-react';
import { useDeleteTheory, useTheory, useUpdateTheory, useUpdateTheoryCanvas, type TheoryDetail } from '@cinefolify/core/hooks';
import type { Json } from '@cinefolify/core/db.types';
import { titleRouteId } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { episodeTag, SpoilerGate, useSpoilerCover } from '@/components/cards';
import { Comments } from '@/components/Comments';
import { ConfirmDialog, Dialog } from '@/components/Dialog';
import { EpisodeScopeField, type EpisodeScope } from '@/components/EpisodeScope';
import { Page } from '@/components/layout';
import { Markdown } from '@/components/Markdown';
import { MarkdownEditor } from '@/components/MarkdownEditor';
import { Menu } from '@/components/Menu';
import { UserAvatar } from '@/components/media';
import { LikeButton, ShareButton, VisibilityBadge, VisibilityPicker } from '@/components/social';
import { Button, ErrorNote, Field, Input, Skeleton, Spinner } from '@/components/ui';
import { outlineToMarkdown, type CanvasApi } from '@/lib/canvas-api';
import { useMotionPresets } from '@/lib/motion';
import { displayNameOf, useMe } from '@/lib/session';
import { useTheme } from '@/lib/theme';
import { cn, downloadBlob, downloadText, fileSlug, relative, type Visibility } from '@/lib/utils';
import NotFoundPage from './NotFound';

const TheoryCanvas = lazy(() => import('@/components/TheoryCanvas'));

type SaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

export default function TheoryDetailPage() {
  const { id = '' } = useParams();
  const { userId } = useMe();
  const theoryQ = useTheory(id, userId);
  const theory = theoryQ.data;

  if (theoryQ.isLoading) {
    return (
      <Page wide>
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-3 h-10 w-2/3" />
        <Skeleton className="mt-8 h-[60vh] w-full rounded-2xl" />
      </Page>
    );
  }
  if (theoryQ.error) {
    return (
      <Page>
        <ErrorNote error={theoryQ.error} onRetry={() => theoryQ.refetch()} />
      </Page>
    );
  }
  if (!theory) return <NotFoundPage message="Essa teoria não existe ou não está visível para você." />;
  return <TheoryView key={theory.id} theory={theory} isOwner={theory.user_id === userId} />;
}

function TheoryView({ theory, isOwner }: { theory: TheoryDetail; isOwner: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { isDark } = useTheme();
  const { headline } = useMotionPresets();
  const update = useUpdateTheory();
  const remove = useDeleteTheory();
  const t = theory.titles;
  const isCanvas = theory.type === 'canvas';
  const author = displayNameOf(theory.user);
  const tag = episodeTag(theory.season_number, theory.episode_number);
  const cover = useSpoilerCover(
    theory.id,
    { kind: 'theory', titleId: theory.title_id, titleType: t?.type, season: theory.season_number, episode: theory.episode_number },
    theory.user_id
  );

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingText, setEditingText] = useState(false);
  const [text, setText] = useState(theory.markdown_content ?? '');
  const [expanded, setExpanded] = useState(false);
  const canvas = useCanvasAutosave(theory.id, isOwner && isCanvas);

  useEffect(() => {
    if (location.hash === '#comentarios') {
      requestAnimationFrame(() => document.getElementById('comentarios')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }, [location.hash]);

  // Esc sai da tela cheia do quadro (quando o foco não está editando texto no tldraw)
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target as HTMLElement)?.closest?.('.tl-container')) setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  const base = fileSlug(`teoria-${theory.name}`);
  const exportMarkdown = () => {
    const meta = { name: theory.name, titleName: t?.title ?? 'título', author: theory.user?.username };
    const md = isCanvas
      ? canvas.api
        ? outlineToMarkdown(canvas.api.outline(), meta)
        : null
      : `# ${theory.name}\n\nTeoria${meta.author ? ` de @${meta.author}` : ''} sobre *${meta.titleName}*. Exportada do Cinefolify.\n\n${theory.markdown_content ?? ''}\n`;
    if (md) downloadText(md, `${base}.md`, 'text/markdown');
  };

  const exportItems = isCanvas
    ? [
        {
          label: 'Imagem PNG',
          icon: <ImageIcon className="h-4 w-4" />,
          disabled: !canvas.api,
          onSelect: async () => {
            const blob = await canvas.api?.exportPng();
            if (blob) downloadBlob(blob, `${base}.png`);
            else toast({ type: 'info', title: 'O quadro está vazio' });
          },
        },
        {
          label: 'Vetor SVG',
          icon: <FileCode2 className="h-4 w-4" />,
          disabled: !canvas.api,
          onSelect: async () => {
            const svg = await canvas.api?.exportSvg();
            if (svg) downloadText(svg, `${base}.svg`, 'image/svg+xml');
            else toast({ type: 'info', title: 'O quadro está vazio' });
          },
        },
        {
          label: 'Snapshot JSON',
          hint: 'tldraw',
          icon: <FileJson className="h-4 w-4" />,
          disabled: !canvas.api,
          onSelect: () => {
            const snap = canvas.api?.snapshot();
            if (snap) downloadText(JSON.stringify(snap, null, 2), `${base}.tldraw.json`);
          },
        },
        { label: 'Markdown', hint: 'textos do quadro', icon: <FileText className="h-4 w-4" />, disabled: !canvas.api, onSelect: exportMarkdown },
      ]
    : [{ label: 'Markdown', icon: <FileText className="h-4 w-4" />, onSelect: exportMarkdown }];

  const saveText = () => {
    update.mutate(
      { id: theory.id, markdown_content: text.trim() },
      {
        onSuccess: () => {
          setEditingText(false);
          toast({ type: 'success', title: 'Teoria atualizada' });
        },
        onError: (e) => toast({ type: 'error', title: 'Não deu para salvar', description: e.message }),
      }
    );
  };

  const doDelete = () => {
    remove.mutate(theory.id, {
      onSuccess: () => {
        toast({ type: 'success', title: 'Teoria apagada' });
        navigate(t ? `/title/${titleRouteId(t.type, t.tmdb_id)}` : '/', { replace: true });
      },
      onError: (e) => toast({ type: 'error', title: 'Não deu para apagar', description: e.message }),
    });
  };

  return (
    <Page wide>
      <button type="button" onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-1.5 text-body-sm text-fg-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Voltar
      </button>

      <motion.header {...headline} className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0 max-w-3xl">
          <p className="overline flex items-center gap-1.5">
            {isCanvas ? <PenTool className="h-3.5 w-3.5" aria-hidden /> : <FileText className="h-3.5 w-3.5" aria-hidden />}
            Teoria {isCanvas ? 'em quadro' : 'em texto'}
            {t && (
              <>
                {' · '}
                <Link to={`/title/${titleRouteId(t.type, t.tmdb_id)}`} className="normal-case tracking-normal text-fg underline-offset-4 hover:underline">
                  {t.title}
                </Link>
              </>
            )}
            {tag && <span className="normal-case tracking-normal">· até {tag}</span>}
          </p>
          <h1 className="mt-2 text-display-md font-bold text-fg">{cover.covered ? 'Teoria com spoiler' : `“${theory.name}”`}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link to={theory.user?.username ? `/u/${theory.user.username}` : '#'} className="flex items-center gap-2">
              <UserAvatar src={theory.user?.avatar_url} name={author} size={30} />
              <span className="text-body-sm font-medium text-fg">{author}</span>
            </Link>
            <span className="text-caption text-fg-muted">
              {relative(theory.created_at)}
              {theory.edited_at ? ' · editada' : ''}
            </span>
            <VisibilityBadge value={theory.visibility} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <LikeButton target="theory" id={theory.id} liked={theory.user_like} count={Number(theory.likes_count ?? 0)} />
          {t && !cover.covered && (
            <ShareButton
              data={{ kind: 'theory', titleName: t.title, type: t.type, tmdbId: t.tmdb_id, author: theory.user?.username, name: theory.name, body: theory.markdown_content, season: theory.season_number, episode: theory.episode_number }}
            />
          )}
          {!cover.covered && (
            <Menu
              label="Exportar"
              items={exportItems}
              trigger={({ open, toggle, id }) => (
                <Button variant="ghost" size="sm" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} icon={<Download className="h-4 w-4" />}>
                  Exportar
                  <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
                </Button>
              )}
            />
          )}
          {isOwner && (
            <>
              <Button variant="ghost" size="sm" onClick={() => setEditOpen(true)} icon={<Pencil className="h-4 w-4" />}>
                Detalhes
              </Button>
              <Button variant="quiet" size="sm" onClick={() => setConfirmDelete(true)} icon={<Trash2 className="h-4 w-4" />} aria-label="Apagar teoria" />
            </>
          )}
        </div>
      </motion.header>

      <div className="mt-10">
        {cover.covered ? (
          // Sem children: o blur do SpoilerGate prenderia a tela cheia do quadro
          <div className="max-w-3xl">
            <SpoilerGate id={theory.id} active message={cover.message}>
              {null}
            </SpoilerGate>
          </div>
        ) : isCanvas ? (
          // Mesma árvore nos dois modos: trocar só as classes não remonta o tldraw
          <div className={cn(expanded ? 'fixed inset-0 z-modal flex flex-col bg-bg' : 'space-y-3')}>
            <div className={cn('flex items-center justify-between gap-3', expanded && 'border-b border-border px-4 py-2')}>
              <div className="flex min-w-0 items-center gap-3">
                {isOwner ? (
                  <SaveIndicator state={canvas.state} savedAt={canvas.savedAt} onRetry={canvas.saveNow} />
                ) : (
                  <span className="rounded-full bg-subtle px-3 py-1 text-caption text-fg-muted">Só leitura · quem criou pode editar</span>
                )}
                {expanded && <span className="truncate text-body-sm font-medium text-fg">“{theory.name}”</span>}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setExpanded((e) => !e)}
                icon={expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                title={expanded ? 'Sair da tela cheia (Esc)' : 'Tela cheia'}
              >
                {expanded ? 'Sair da tela cheia' : 'Tela cheia'}
              </Button>
            </div>
            <div
              className={cn(
                'relative overflow-hidden bg-bg-elevated',
                expanded ? 'flex-1' : 'h-[70vh] min-h-[480px] rounded-2xl border border-border'
              )}
            >
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center">
                    <Spinner label="Abrindo o quadro" />
                  </div>
                }
              >
                <TheoryCanvas initial={theory.canvas_json} readOnly={!isOwner} dark={isDark} onReady={canvas.setApi} onDocumentChange={canvas.onChange} />
              </Suspense>
            </div>
          </div>
        ) : editingText ? (
          <div className="max-w-4xl space-y-3">
            <MarkdownEditor label="Texto da teoria" value={text} onChange={setText} minHeight={360} onSubmit={saveText} submitHint="Ctrl+Enter salva" autoFocus />
            <div className="flex gap-2">
              <Button onClick={saveText} loading={update.isPending}>
                Salvar texto
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setText(theory.markdown_content ?? '');
                  setEditingText(false);
                }}
              >
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl">
            {theory.markdown_content ? <Markdown source={theory.markdown_content} className="text-body-lg" /> : <p className="text-body-sm text-fg-muted">Sem texto ainda.</p>}
            {isOwner && (
              <Button variant="secondary" size="sm" className="mt-6" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditingText(true)}>
                Editar texto
              </Button>
            )}
          </div>
        )}
      </div>

      <div id="comentarios" className="mt-14 max-w-3xl scroll-mt-8 border-t border-border pt-10">
        {cover.covered ? (
          <p className="text-body-sm text-fg-muted">Os comentários aparecem junto com a teoria.</p>
        ) : (
          <Comments parent={{ kind: 'theory', id: theory.id }} ownerId={theory.user_id} />
        )}
      </div>

      {isOwner && <EditDetailsDialog open={editOpen} onClose={() => setEditOpen(false)} theory={theory} />}

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={doDelete}
        loading={remove.isPending}
        destructive
        title="Apagar esta teoria?"
        description={isCanvas ? 'O quadro, as curtidas e os comentários vão junto. Exporte antes se quiser guardar.' : 'Curtidas e comentários vão junto. Não dá para desfazer.'}
        confirmLabel="Apagar"
      />
    </Page>
  );
}

/**
 * Auto-save do quadro: 2 s depois da última mudança grava o snapshot.
 * Se a pessoa mexer durante a gravação, agenda outra. Ao sair da tela, grava o que faltou.
 */
function useCanvasAutosave(theoryId: string, enabled: boolean) {
  const save = useUpdateTheoryCanvas();
  const [api, setApiState] = useState<CanvasApi | null>(null);
  const [state, setState] = useState<SaveState>('idle');
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const apiRef = useRef<CanvasApi | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirty = useRef(false);
  const saving = useRef(false);
  const mutateRef = useRef(save.mutate);
  mutateRef.current = save.mutate;

  const saveNow = useCallback(() => {
    if (!enabled || !apiRef.current) return;
    if (timer.current) clearTimeout(timer.current);
    if (saving.current) return; // a gravação em curso agenda a próxima
    dirty.current = false;
    saving.current = true;
    setState('saving');
    mutateRef.current(
      { id: theoryId, canvas_json: apiRef.current.snapshot() as Json },
      {
        onSuccess: () => {
          saving.current = false;
          setSavedAt(new Date());
          if (dirty.current) {
            setState('pending');
            timer.current = setTimeout(() => saveNow(), 2000);
          } else setState('saved');
        },
        onError: () => {
          saving.current = false;
          dirty.current = true;
          setState('error');
        },
      }
    );
  }, [enabled, theoryId]);

  const onChange = useCallback(() => {
    if (!enabled) return;
    dirty.current = true;
    setState((s) => (s === 'saving' ? s : 'pending'));
    if (saving.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => saveNow(), 2000);
  }, [enabled, saveNow]);

  const setApi = useCallback((next: CanvasApi) => {
    apiRef.current = next;
    setApiState(next);
  }, []);

  // Fechar a janela com mudança pendente: o navegador pergunta antes
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current || saving.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Saiu da tela com mudança pendente: grava na hora (a mutation segue mesmo desmontada)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (enabled && dirty.current && !saving.current && apiRef.current) {
        mutateRef.current({ id: theoryId, canvas_json: apiRef.current.snapshot() as Json });
      }
    },
    [enabled, theoryId]
  );

  return { api, setApi, onChange, saveNow, state, savedAt };
}

function SaveIndicator({ state, savedAt, onRetry }: { state: SaveState; savedAt: Date | null; onRetry: () => void }) {
  const content = (() => {
    switch (state) {
      case 'pending':
        return { icon: <UploadCloud className="h-3.5 w-3.5" />, text: 'Alterações não salvas', tone: 'text-fg-muted' };
      case 'saving':
        return { icon: <Spinner className="[&_svg]:h-3.5 [&_svg]:w-3.5" label="Salvando" />, text: 'Salvando…', tone: 'text-fg-muted' };
      case 'saved':
        return { icon: <Check className="h-3.5 w-3.5" />, text: savedAt ? `Salvo ${relative(savedAt.toISOString())}` : 'Salvo', tone: 'text-success' };
      case 'error':
        return { icon: <AlertTriangle className="h-3.5 w-3.5 text-error" />, text: 'Não salvou', tone: 'text-fg' };
      default:
        return { icon: <Check className="h-3.5 w-3.5" />, text: 'Tudo salvo', tone: 'text-fg-muted' };
    }
  })();
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-caption">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={state} className={cn('inline-flex items-center gap-1.5', content.tone)} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
          {content.icon}
          {content.text}
        </motion.span>
      </AnimatePresence>
      {state === 'error' && (
        <button type="button" onClick={onRetry} className="font-semibold text-fg underline underline-offset-2">
          Tentar de novo
        </button>
      )}
    </span>
  );
}

function EditDetailsDialog({ open, onClose, theory }: { open: boolean; onClose: () => void; theory: TheoryDetail }) {
  const update = useUpdateTheory();
  const { toast } = useToast();
  const [name, setName] = useState(theory.name);
  const [visibility, setVisibility] = useState<Visibility>(theory.visibility);
  const [scope, setScope] = useState<EpisodeScope>({ season: theory.season_number, episode: theory.episode_number });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(theory.name);
      setVisibility(theory.visibility);
      setScope({ season: theory.season_number, episode: theory.episode_number });
      setError(null);
    }
  }, [open, theory.name, theory.visibility, theory.season_number, theory.episode_number]);

  const save = () => {
    if (name.trim().length < 3) return setError('Dê um nome com pelo menos 3 letras.');
    update.mutate(
      { id: theory.id, name: name.trim(), visibility, season_number: scope.season, episode_number: scope.episode },
      {
        onSuccess: () => {
          toast({ type: 'success', title: 'Teoria atualizada' });
          onClose();
        },
        onError: (e) => toast({ type: 'error', title: 'Não deu para salvar', description: e.message }),
      }
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Detalhes da teoria"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={save} loading={update.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <Field label="Nome" htmlFor="theory-edit-name" error={error}>
          <Input id="theory-edit-name" value={name} onChange={(e) => setName(e.target.value.slice(0, 120))} invalid={!!error} data-autofocus />
        </Field>
        {theory.titles && <EpisodeScopeField type={theory.titles.type} tmdbId={theory.titles.tmdb_id} value={scope} onChange={setScope} />}
        <Field label="Quem pode ver">
          <VisibilityPicker value={visibility} onChange={setVisibility} />
        </Field>
      </div>
    </Dialog>
  );
}
