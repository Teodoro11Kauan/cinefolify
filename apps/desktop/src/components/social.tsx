import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Globe, Heart, Lock, Share2, Users } from 'lucide-react';
import { useToggleLike, type LikeTarget } from '@cinefolify/core/hooks';
import { buildShareMessage } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { cn, shareOrCopy, VISIBILITY_LABEL, type Visibility } from '@/lib/utils';
import { springs } from '@/lib/motion';
import { useMe } from '@/lib/session';

export function LikeButton({
  target,
  id,
  liked,
  count,
  className,
}: {
  target: LikeTarget;
  id: string;
  liked: boolean;
  count: number;
  className?: string;
}) {
  const { userId } = useMe();
  const toggle = useToggleLike();
  const { toast } = useToast();
  const reduced = useReducedMotion();

  const onClick = () => {
    if (!userId) return;
    toggle.mutate(
      { target, id, userId, liked },
      { onError: () => toast({ type: 'error', title: 'Não deu para curtir agora', description: 'Confira a conexão e tente de novo.' }) }
    );
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={liked}
      aria-label={liked ? `Descurtir (${count})` : `Curtir (${count})`}
      className={cn(
        'group inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-body-sm transition-colors',
        liked ? 'text-accent-text' : 'text-fg-muted hover:bg-subtle hover:text-fg',
        className
      )}
    >
      <motion.span
        key={liked ? 'on' : 'off'}
        initial={reduced ? false : { scale: liked ? 0.6 : 1 }}
        animate={{ scale: 1 }}
        transition={springs.snappy}
        className="inline-flex"
      >
        <Heart className="h-4 w-4" fill={liked ? 'currentColor' : 'none'} aria-hidden />
      </motion.span>
      <span className="relative inline-flex min-w-[1ch] overflow-hidden tabular-nums">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={count}
            initial={reduced ? false : { y: liked ? 10 : -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduced ? undefined : { y: liked ? -10 : 10, opacity: 0 }}
            transition={springs.snappy}
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}

type ShareInput = Parameters<typeof buildShareMessage>[0];

export function ShareButton({ data, className, compact }: { data: ShareInput; className?: string; compact?: boolean }) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const onClick = async () => {
    setBusy(true);
    const result = await shareOrCopy(buildShareMessage(data));
    setBusy(false);
    if (result === 'copied') toast({ type: 'success', title: 'Texto copiado', description: 'Cole onde quiser. O spoiler fica escondido.' });
    if (result === 'failed') toast({ type: 'error', title: 'Não deu para copiar' });
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-label="Compartilhar"
      title="Compartilhar"
      className={cn('inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-body-sm text-fg-muted transition-colors hover:bg-subtle hover:text-fg', className)}
    >
      <Share2 className="h-4 w-4" aria-hidden />
      {!compact && <span>Compartilhar</span>}
    </button>
  );
}

const VIS_ICON = { public: Globe, followers: Users, private: Lock } as const;

export function VisibilityBadge({ value, className }: { value: Visibility | null | undefined; className?: string }) {
  if (!value || value === 'public') return null;
  const Icon = VIS_ICON[value];
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-caption text-fg-muted', className)}>
      <Icon className="h-3 w-3" aria-hidden />
      {VISIBILITY_LABEL[value]}
    </span>
  );
}

export function VisibilityPicker({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  const options: { value: Visibility; hint: string }[] = [
    { value: 'public', hint: 'Qualquer pessoa' },
    { value: 'followers', hint: 'Quem segue você' },
    { value: 'private', hint: 'Só você' },
  ];
  return (
    <div role="radiogroup" aria-label="Quem pode ver" className="grid grid-cols-3 gap-2">
      {options.map((o) => {
        const Icon = VIS_ICON[o.value];
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex flex-col items-start gap-1 rounded-xl border px-3 py-2.5 text-left transition-colors',
              active ? 'border-accent bg-accent-light' : 'border-border hover:border-border-strong'
            )}
          >
            <span className="inline-flex items-center gap-1.5 text-body-sm font-medium text-fg">
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {VISIBILITY_LABEL[o.value]}
            </span>
            <span className="text-caption text-fg-muted">{o.hint}</span>
          </button>
        );
      })}
    </div>
  );
}
