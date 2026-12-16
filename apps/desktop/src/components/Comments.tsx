import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Trash2 } from 'lucide-react';
import { useComments, useCreateComment, useDeleteComment, type CommentParent, type CommentWithUser } from '@cinefolify/core/hooks';
import { useToast } from '@cinefolify/ui';
import { relative } from '@/lib/utils';
import { useMotionPresets } from '@/lib/motion';
import { displayNameOf, useMe } from '@/lib/session';
import { UserAvatar } from './media';
import { LikeButton } from './social';
import { Button, ErrorNote, IconButton, Skeleton, Textarea } from './ui';
import { ConfirmDialog } from './Dialog';

const MAX = 2000;

/** Conversa de uma review/teoria. O dono do conteúdo pode apagar comentários. */
export function Comments({ parent, ownerId }: { parent: CommentParent; ownerId: string | null }) {
  const { userId, profile } = useMe();
  const query = useComments(parent, userId);
  const create = useCreateComment();
  const remove = useDeleteComment();
  const { toast } = useToast();
  const { list, listItem } = useMotionPresets();
  const [text, setText] = useState('');
  const [toDelete, setToDelete] = useState<CommentWithUser | null>(null);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const content = text.trim();
    if (!content || !userId) return;
    create.mutate(
      { parent, userId, content },
      {
        onSuccess: () => setText(''),
        onError: () => toast({ type: 'error', title: 'Comentário não enviado', description: 'Tente de novo em instantes.' }),
      }
    );
  };

  const comments = query.data ?? [];

  return (
    <section aria-labelledby="comments-title" className="space-y-6">
      <h2 id="comments-title" className="text-heading-md text-fg">
        Conversa <span className="font-body text-body-md font-normal text-fg-muted">({comments.length})</span>
      </h2>

      <form onSubmit={submit} className="flex gap-3">
        <UserAvatar src={profile?.avatar_url} name={displayNameOf(profile)} size={36} className="mt-1" />
        <div className="flex-1 space-y-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Escreva um comentário"
            aria-label="Seu comentário"
            className="min-h-[72px]"
          />
          <div className="flex items-center justify-between">
            <span className="text-caption text-fg-muted tabular-nums">
              {text.length > MAX * 0.8 ? `${text.length}/${MAX}` : 'Ctrl+Enter envia'}
            </span>
            <Button type="submit" size="sm" loading={create.isPending} disabled={!text.trim()}>
              Comentar
            </Button>
          </div>
        </div>
      </form>

      {query.isLoading ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : query.error ? (
        <ErrorNote error={query.error} onRetry={() => query.refetch()} />
      ) : comments.length === 0 ? (
        <p className="text-body-sm text-fg-muted">Ninguém comentou ainda. Puxe o assunto.</p>
      ) : (
        <motion.ul variants={list} initial="hidden" animate="show" className="space-y-5">
          <AnimatePresence initial={false}>
            {comments.map((c) => {
              const canDelete = c.user_id === userId || ownerId === userId;
              const name = displayNameOf(c.user);
              return (
                <motion.li key={c.id} variants={listItem} exit={{ opacity: 0, height: 0 }} layout className="flex gap-3">
                  <Link to={c.user?.username ? `/u/${c.user.username}` : '#'} className="mt-0.5 shrink-0" aria-label={`Perfil de ${name}`}>
                    <UserAvatar src={c.user?.avatar_url} name={name} size={36} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-body-sm font-semibold text-fg">{name}</span>
                      {c.user?.username && <span className="text-caption text-fg-muted">@{c.user.username}</span>}
                      <span className="text-caption text-fg-muted">· {relative(c.created_at)}</span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-body-sm text-fg">{c.content}</p>
                    <div className="-ml-2 mt-1 flex items-center gap-1">
                      <LikeButton target="comment" id={c.id} liked={c.user_like} count={Number(c.likes_count ?? 0)} />
                      {canDelete && (
                        <IconButton label="Apagar comentário" size="sm" onClick={() => setToDelete(c)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </IconButton>
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Apagar comentário?"
        description="Ele some para todo mundo. Não dá para desfazer."
        confirmLabel="Apagar"
        destructive
        onConfirm={() => {
          if (!toDelete) return;
          remove.mutate(
            { comment: toDelete },
            { onError: () => toast({ type: 'error', title: 'Não deu para apagar o comentário' }) }
          );
          setToDelete(null);
        }}
      />
    </section>
  );
}
