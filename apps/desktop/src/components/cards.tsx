import { useId, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EyeOff, FileText, MessageCircle, Pencil, PenTool, Trash2 } from 'lucide-react';
import { useSpoilerCheck, useSpoilerReveal, type FeedItem, type ProfileSummary } from '@cinefolify/core/hooks';
import { episodeLabel, markdownExcerpt, parseCriteriaScores, titleRouteId, type SpoilerTarget } from '@cinefolify/core/utils';
import { cn, relative, type Visibility } from '@/lib/utils';
import { springs } from '@/lib/motion';
import { displayNameOf, useMe } from '@/lib/session';
import { Poster, UserAvatar } from './media';
import { ScoreBadge, CriteriaBreakdown } from './Rating';
import { LikeButton, ShareButton, VisibilityBadge } from './social';
import { Markdown } from './Markdown';
import { IconButton } from './ui';

type TitleRef = { id?: number | null; tmdb_id: number; title: string; poster_path?: string | null; type: 'movie' | 'tv' } | null;

export const episodeTag = episodeLabel;

/** Compara uma teoria/review com o progresso de quem lê. `covered` = esconder agora. */
export function useSpoilerCover(id: string, target: Omit<SpoilerTarget, 'isOwner'>, authorId: string) {
  const { userId } = useMe();
  const check = useSpoilerCheck(userId)({ ...target, isOwner: authorId === userId });
  const [revealed] = useSpoilerReveal(id);
  return { ...check, covered: check.hidden && !revealed };
}

/**
 * Cobre o conteúdo com spoiler até a pessoa pedir. Com `id`, a escolha vale
 * em todas as telas até fechar o app.
 */
export function SpoilerGate({ id, active, message, children, compact }: { id?: string; active: boolean; message?: string | null; children: ReactNode; compact?: boolean }) {
  const ownId = useId();
  const [open, reveal] = useSpoilerReveal(id ?? ownId);
  const reduced = useReducedMotion();
  if (!active || open) {
    return (
      <motion.div initial={active && !reduced ? { opacity: 0, filter: 'blur(4px)' } : false} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.25 }}>
        {children}
      </motion.div>
    );
  }
  return (
    <button
      type="button"
      onClick={reveal}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl border border-dashed border-border-strong bg-subtle text-left transition-colors hover:border-accent',
        compact ? 'px-3 py-2.5' : 'px-4 py-4'
      )}
    >
      <EyeOff className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
      <span className="text-body-sm text-fg">
        {message ?? 'Tem spoiler aqui.'} <span className="font-semibold underline decoration-accent decoration-2 underline-offset-4">Mostrar mesmo assim</span>
      </span>
    </button>
  );
}

function AuthorLine({ user, createdAt, editedAt, visibility, verb }: { user: ProfileSummary | null; createdAt: string | null; editedAt?: string | null; visibility?: Visibility | null; verb?: string }) {
  const name = displayNameOf(user);
  const profileLink = user?.username ? `/u/${user.username}` : null;
  return (
    <div className="flex min-w-0 items-center gap-3">
      {profileLink ? (
        <Link to={profileLink} aria-label={`Perfil de ${name}`} className="shrink-0">
          <UserAvatar src={user?.avatar_url} name={name} size={38} />
        </Link>
      ) : (
        <UserAvatar src={user?.avatar_url} name={name} size={38} />
      )}
      <div className="min-w-0 leading-tight">
        <p className="truncate text-body-sm text-fg">
          {profileLink ? (
            <Link to={profileLink} className="font-semibold hover:underline">
              {name}
            </Link>
          ) : (
            <span className="font-semibold">{name}</span>
          )}
          {verb && <span className="text-fg-muted"> {verb}</span>}
        </p>
        <p className="flex items-center gap-2 text-caption text-fg-muted">
          {user?.username && <span>@{user.username}</span>}
          {createdAt && <span>· {relative(createdAt)}</span>}
          {editedAt && <span>· editada</span>}
          <VisibilityBadge value={visibility} />
        </p>
      </div>
    </div>
  );
}

function CommentsLink({ to, count }: { to: string; count: number }) {
  return (
    <Link
      to={to}
      aria-label={`${count} ${count === 1 ? 'comentário' : 'comentários'}`}
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-body-sm text-fg-muted transition-colors hover:bg-subtle hover:text-fg"
    >
      <MessageCircle className="h-4 w-4" aria-hidden />
      <span className="tabular-nums">{count}</span>
    </Link>
  );
}

// ============================================================================
// Feed
// ============================================================================

export function FeedCard({ item }: { item: FeedItem }) {
  return item.type === 'review' ? <FeedReview item={item} /> : <FeedTheory item={item} />;
}

function FeedReview({ item }: { item: FeedItem }) {
  const t = item.titles;
  const href = `/review/${item.id}`;
  const tag = episodeTag(item.season_number, item.episode_number);
  const excerpt = markdownExcerpt(item.content, 320);
  const cover = useSpoilerCover(item.id, { kind: 'review', titleId: item.title_id, titleType: t?.type, season: item.season_number, episode: item.episode_number }, item.user_id);
  return (
    <article className="group rounded-2xl border border-border bg-bg-elevated p-5 shadow-soft transition-shadow hover:shadow-medium">
      <div className="flex items-start justify-between gap-4">
        <AuthorLine user={item.user} createdAt={item.created_at} visibility={item.visibility} verb="avaliou" />
        <ScoreBadge value={item.rating_overall} size="sm" className="shrink-0" />
      </div>
      <div className="mt-4 flex gap-4">
        {t && (
          <Link to={`/title/${titleRouteId(t.type, t.tmdb_id)}`} className="w-[72px] shrink-0" aria-label={`Abrir ${t.title}`}>
            <Poster path={t.poster_path} title={t.title} type={t.type} size="w154" rounded="rounded-lg" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <Link to={href} className="block">
            <h3 className="text-heading-sm text-fg group-hover:text-accent-text">
              {t?.title ?? 'Título'}
              {tag && <span className="ml-2 align-middle font-body text-caption font-semibold text-secondary-text">{tag}</span>}
            </h3>
          </Link>
          <div className="mt-2">
            <SpoilerGate id={item.id} active={!!item.spoilers || cover.hidden} message={cover.message} compact>
              <Link to={href} className="block text-body-sm leading-relaxed text-fg-muted">
                {excerpt || 'Sem texto, só a nota.'}
              </Link>
            </SpoilerGate>
          </div>
        </div>
      </div>
      <footer className="-ml-2 mt-4 flex items-center gap-1">
        <LikeButton target="review" id={item.id} liked={item.user_like} count={Number(item.likes_count ?? 0)} />
        <CommentsLink to={`${href}#comentarios`} count={Number(item.comments_count ?? 0)} />
        {t && !cover.covered && (
          <ShareButton
            compact
            data={{
              kind: 'review',
              titleName: t.title,
              type: t.type,
              tmdbId: t.tmdb_id,
              author: item.user?.username,
              rating: item.rating_overall,
              body: item.content,
              season: item.season_number,
              episode: item.episode_number,
            }}
          />
        )}
        <Link to={href} className="ml-auto text-body-sm font-medium text-accent-text hover:underline">
          Ler review
        </Link>
      </footer>
    </article>
  );
}

function FeedTheory({ item }: { item: FeedItem }) {
  const t = item.titles;
  const href = `/theory/${item.id}`;
  const isCanvas = item.theory_type === 'canvas';
  const Icon = isCanvas ? PenTool : FileText;
  const excerpt = isCanvas ? '' : markdownExcerpt(item.markdown_content, 280);
  const tag = episodeTag(item.season_number, item.episode_number);
  const cover = useSpoilerCover(item.id, { kind: 'theory', titleId: item.title_id, titleType: t?.type, season: item.season_number, episode: item.episode_number }, item.user_id);
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border bg-bg-elevated p-5 pl-7 shadow-soft transition-shadow hover:shadow-medium">
      <span className="absolute inset-y-0 left-0 w-1.5 bg-secondary" aria-hidden />
      <AuthorLine user={item.user} createdAt={item.created_at} visibility={item.visibility} verb="lançou uma teoria" />
      <p className="overline mt-4 flex items-center gap-1.5 text-secondary-text">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {isCanvas ? 'Teoria em quadro' : 'Teoria'}
        {t && <span className="normal-case tracking-normal text-fg-muted">· {t.title}</span>}
        {tag && <span className="normal-case tracking-normal text-fg-muted">· até {tag}</span>}
      </p>
      <div className="mt-1.5">
        <SpoilerGate id={item.id} active={cover.hidden} message={cover.message} compact>
          <Link to={href} className="block">
            <h3 className="text-heading-md text-fg group-hover:text-accent-text">“{item.name ?? 'Sem nome'}”</h3>
            {excerpt ? (
              <p className="mt-2 text-body-sm leading-relaxed text-fg-muted">{excerpt}</p>
            ) : isCanvas ? (
              <p className="mt-2 text-body-sm text-fg-muted">Um quadro com ligações e anotações. Abra para ver.</p>
            ) : null}
          </Link>
        </SpoilerGate>
      </div>
      <footer className="-ml-2 mt-4 flex items-center gap-1">
        <LikeButton target="theory" id={item.id} liked={item.user_like} count={Number(item.likes_count ?? 0)} />
        <CommentsLink to={`${href}#comentarios`} count={Number(item.comments_count ?? 0)} />
        {t && !cover.covered && (
          <ShareButton
            compact
            data={{ kind: 'theory', titleName: t.title, type: t.type, tmdbId: t.tmdb_id, author: item.user?.username, name: item.name, body: item.markdown_content, season: item.season_number, episode: item.episode_number }}
          />
        )}
        <Link to={href} className="ml-auto text-body-sm font-medium text-accent-text hover:underline">
          Abrir teoria
        </Link>
      </footer>
    </article>
  );
}

// ============================================================================
// Review completa (página do título)
// ============================================================================

export interface ReviewLike {
  id: string;
  user_id: string;
  title_id: number;
  content: string;
  rating_overall: number;
  rating_criteria: unknown;
  spoilers: boolean | null;
  visibility: Visibility | null;
  season_number: number | null;
  episode_number: number | null;
  likes_count: number | null;
  comments_count: number | null;
  created_at: string | null;
  edited_at?: string | null;
  user_like: boolean;
  user: ProfileSummary | null;
}

export function ReviewItem({
  review,
  title,
  isOwner,
  onDelete,
}: {
  review: ReviewLike;
  title: TitleRef;
  isOwner: boolean;
  onDelete?: () => void;
}) {
  const tag = episodeTag(review.season_number, review.episode_number);
  const criteria = parseCriteriaScores(review.rating_criteria);
  const cover = useSpoilerCover(review.id, { kind: 'review', titleId: review.title_id, titleType: title?.type, season: review.season_number, episode: review.episode_number }, review.user_id);
  const href = `/review/${review.id}`;
  return (
    <article className="border-b border-border py-7 first:pt-2 last:border-0">
      <div className="flex items-start justify-between gap-4">
        <AuthorLine user={review.user} createdAt={review.created_at} editedAt={review.edited_at} visibility={review.visibility} />
        <div className="flex shrink-0 items-center gap-2">
          {tag && <span className="rounded-full bg-secondary-light px-2 py-0.5 text-caption font-semibold text-fg">{tag}</span>}
          <ScoreBadge value={review.rating_overall} size="sm" />
        </div>
      </div>
      <div className="mt-4 pl-[50px]">
        <SpoilerGate id={review.id} active={!!review.spoilers || cover.hidden} message={cover.message}>
          <Markdown source={review.content} className="max-w-prose" />
          {criteria.length > 0 && (
            <div className="mt-4 max-w-sm">
              <CriteriaBreakdown scores={criteria} />
            </div>
          )}
        </SpoilerGate>
        <footer className="-ml-2 mt-4 flex flex-wrap items-center gap-1">
          <LikeButton target="review" id={review.id} liked={review.user_like} count={Number(review.likes_count ?? 0)} />
          <CommentsLink to={`${href}#comentarios`} count={Number(review.comments_count ?? 0)} />
          {title && !cover.covered && (
            <ShareButton
              compact
              data={{
                kind: 'review',
                titleName: title.title,
                type: title.type,
                tmdbId: title.tmdb_id,
                author: review.user?.username,
                rating: review.rating_overall,
                body: review.content,
                season: review.season_number,
                episode: review.episode_number,
              }}
            />
          )}
          {isOwner && (
            <span className="ml-auto flex items-center gap-1">
              <Link
                to={`${href}/edit`}
                aria-label="Editar review"
                title="Editar review"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-fg-muted hover:bg-subtle hover:text-fg"
              >
                <Pencil className="h-4 w-4" />
              </Link>
              {onDelete && (
                <IconButton label="Apagar review" size="sm" onClick={onDelete}>
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              )}
            </span>
          )}
        </footer>
      </div>
    </article>
  );
}

export interface TheoryLike {
  id: string;
  user_id: string;
  title_id: number;
  season_number: number | null;
  episode_number: number | null;
  name: string;
  type: 'canvas' | 'markdown';
  markdown_content: string | null;
  visibility: Visibility;
  likes_count: number;
  comments_count: number;
  created_at: string | null;
  user_like: boolean;
  user: ProfileSummary | null;
}

export function TheoryItem({ theory, title, isOwner, onDelete, index = 0 }: { theory: TheoryLike; title: TitleRef; isOwner: boolean; onDelete?: () => void; index?: number }) {
  const reduced = useReducedMotion();
  const isCanvas = theory.type === 'canvas';
  const Icon = isCanvas ? PenTool : FileText;
  const href = `/theory/${theory.id}`;
  const excerpt = isCanvas ? '' : markdownExcerpt(theory.markdown_content, 200);
  const tag = episodeTag(theory.season_number, theory.episode_number);
  const cover = useSpoilerCover(theory.id, { kind: 'theory', titleId: theory.title_id, titleType: title?.type, season: theory.season_number, episode: theory.episode_number }, theory.user_id);
  return (
    <motion.article
      initial={reduced ? false : { opacity: 0, rotate: index % 2 ? 0.6 : -0.6, y: 10 }}
      animate={{ opacity: 1, rotate: 0, y: 0 }}
      transition={{ ...springs.gentle, delay: reduced ? 0 : Math.min(index, 8) * 0.06 }}
      className="group flex flex-col rounded-2xl border border-border bg-bg-elevated p-5 shadow-soft transition-shadow hover:shadow-medium"
    >
      <p className="overline flex items-center gap-1.5 text-secondary-text">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {isCanvas ? 'Quadro' : 'Texto'}
        {tag && <span className="normal-case tracking-normal text-fg-muted">· até {tag}</span>}
        <VisibilityBadge value={theory.visibility} className="ml-auto normal-case tracking-normal" />
      </p>
      <div className="mt-2 flex-1">
        <SpoilerGate id={theory.id} active={cover.hidden} message={cover.message} compact>
          <Link to={href} className="block">
            <h3 className="text-heading-sm text-fg group-hover:text-accent-text">“{theory.name}”</h3>
            {excerpt && <p className="mt-2 line-clamp-3 text-body-sm text-fg-muted">{excerpt}</p>}
          </Link>
        </SpoilerGate>
      </div>
      <div className="mt-4 flex items-center gap-2 text-caption text-fg-muted">
        <UserAvatar src={theory.user?.avatar_url} name={displayNameOf(theory.user)} size={22} />
        <span className="truncate">{displayNameOf(theory.user)}</span>
        <span>· {relative(theory.created_at)}</span>
      </div>
      <footer className="-ml-2 mt-3 flex items-center gap-1 border-t border-border pt-3">
        <LikeButton target="theory" id={theory.id} liked={theory.user_like} count={Number(theory.likes_count ?? 0)} />
        <CommentsLink to={`${href}#comentarios`} count={Number(theory.comments_count ?? 0)} />
        {title && !cover.covered && (
          <ShareButton
            compact
            data={{ kind: 'theory', titleName: title.title, type: title.type, tmdbId: title.tmdb_id, author: theory.user?.username, name: theory.name, body: theory.markdown_content, season: theory.season_number, episode: theory.episode_number }}
          />
        )}
        {isOwner && onDelete && (
          <IconButton label="Apagar teoria" size="sm" onClick={onDelete} className="ml-auto">
            <Trash2 className="h-4 w-4" />
          </IconButton>
        )}
      </footer>
    </motion.article>
  );
}

/** Pôster + nome do título, para o topo dos editores. */
export function TitleStrip({ title, children }: { title: TitleRef; children?: ReactNode }) {
  if (!title) return null;
  return (
    <div className="flex items-center gap-4">
      <Link to={`/title/${titleRouteId(title.type, title.tmdb_id)}`} className="w-14 shrink-0" aria-label={`Abrir ${title.title}`}>
        <Poster path={title.poster_path} title={title.title} type={title.type} size="w92" rounded="rounded-lg" />
      </Link>
      <div className="min-w-0">
        <p className="overline">{title.type === 'tv' ? 'Série' : 'Filme'}</p>
        <Link to={`/title/${titleRouteId(title.type, title.tmdb_id)}`} className="block truncate font-display text-heading-md font-bold text-fg hover:text-accent-text">
          {title.title}
        </Link>
        {children}
      </div>
    </div>
  );
}
