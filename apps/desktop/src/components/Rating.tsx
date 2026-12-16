import { useId, type CSSProperties } from 'react';
import { Star, X } from 'lucide-react';
import type { CriterionScore } from '@cinefolify/core/utils';
import { clampScore, weightedScore } from '@cinefolify/core/utils';
import { cn, formatScore } from '@/lib/utils';

/** Cinco estrelas para uma nota 0–10 (cada estrela vale 2). Só exibição. */
export function Stars({ value, size = 14, className }: { value: number | null | undefined; size?: number; className?: string }) {
  const v = Math.max(0, Math.min(10, Number(value ?? 0)));
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-hidden>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, (v - i * 2) / 2));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-border-strong" style={{ width: size, height: size }} strokeWidth={1.75} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="text-accent" style={{ width: size, height: size }} fill="currentColor" strokeWidth={1.75} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Nota em destaque: número grande + estrelas. */
export function ScoreBadge({ value, className, size = 'md' }: { value: number | null | undefined; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  if (value == null) return null;
  const sizes = {
    sm: 'text-body-sm px-2 py-0.5',
    md: 'text-body-md px-2.5 py-1',
    lg: 'text-heading-md px-3 py-1.5',
  };
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 rounded-xl bg-accent font-display font-bold text-accent-foreground tabular-nums', sizes[size], className)}
      aria-label={`Nota ${formatScore(value)} de 10`}
    >
      {formatScore(value)}
      <span className="font-body text-[0.7em] font-medium opacity-70">/10</span>
    </span>
  );
}

/** Slider de nota 0–10 com passo 0,5. */
export function RatingInput({
  value,
  onChange,
  label = 'Sua nota',
  disabled,
  invalid,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  label?: string;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const id = useId();
  const v = value ?? 0;
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="text-body-sm font-medium text-fg">
          {label}
        </label>
        <div className="flex items-center gap-2">
          {value != null && <Stars value={value} size={14} />}
          <span className={cn('font-display text-heading-lg font-bold tabular-nums', value == null ? 'text-fg-subtle' : 'text-fg')}>
            {value == null ? '—' : formatScore(value)}
          </span>
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={10}
        step={0.5}
        value={v}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-valuetext={value == null ? 'Sem nota' : `${formatScore(value)} de 10`}
        onChange={(e) => onChange(clampScore(Number(e.target.value)))}
        className={cn('range', invalid && 'ring-2 ring-error/40')}
        style={{ '--fill': `${(value == null ? 0 : v) * 10}%` } as CSSProperties}
      />
      <div className="flex justify-between text-caption text-fg-muted" aria-hidden>
        <span>0</span>
        <span>5</span>
        <span>10</span>
      </div>
    </div>
  );
}

export interface CriterionOption {
  id: string;
  name: string;
  weight: number | null;
  user_id?: string | null;
}

/**
 * Avaliação por critérios. Só os critérios que a pessoa mexeu entram na
 * média; a média ponderada vira a nota geral.
 */
export function CriteriaPicker({
  criteria,
  value,
  onChange,
  disabled,
}: {
  criteria: CriterionOption[];
  value: CriterionScore[];
  onChange: (next: CriterionScore[]) => void;
  disabled?: boolean;
}) {
  const byId = new Map(value.map((s) => [s.id, s]));
  const average = weightedScore(value);

  const set = (c: CriterionOption, score: number) => {
    const entry: CriterionScore = { id: c.id, name: c.name, value: clampScore(score), weight: Number(c.weight ?? 1) || 1 };
    const exists = byId.has(c.id);
    onChange(exists ? value.map((s) => (s.id === c.id ? entry : s)) : [...value, entry]);
  };
  const remove = (id: string) => onChange(value.filter((s) => s.id !== id));

  if (!criteria.length) {
    return <p className="text-body-sm text-fg-muted">Nenhum critério cadastrado ainda. Crie os seus em Ajustes.</p>;
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {criteria.map((c) => {
          const score = byId.get(c.id);
          const v = score?.value ?? 5;
          return (
            <li key={c.id} className={cn('grid grid-cols-[minmax(0,9rem)_1fr_3.5rem] items-center gap-3', !score && 'opacity-70')}>
              <span className="truncate text-body-sm text-fg">
                {c.name}
                {Number(c.weight ?? 1) !== 1 && <span className="ml-1 text-caption text-fg-muted">×{formatScore(Number(c.weight))}</span>}
              </span>
              <input
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={v}
                disabled={disabled}
                aria-label={`Nota para ${c.name}`}
                aria-valuetext={score ? `${formatScore(score.value)} de 10` : 'Sem nota'}
                onChange={(e) => set(c, Number(e.target.value))}
                className="range"
                style={{ '--fill': `${score ? v * 10 : 0}%` } as CSSProperties}
              />
              <span className="flex items-center justify-end gap-1">
                <span className={cn('font-display font-bold tabular-nums', score ? 'text-fg' : 'text-fg-subtle')}>{score ? formatScore(score.value) : '—'}</span>
                {score && (
                  <button
                    type="button"
                    onClick={() => remove(c.id)}
                    aria-label={`Tirar ${c.name} da média`}
                    className="rounded-md p-0.5 text-fg-subtle hover:bg-subtle hover:text-fg"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center justify-between rounded-xl bg-subtle px-4 py-3">
        <span className="text-body-sm text-fg-muted">
          Média ponderada {value.length ? `(${value.length} ${value.length === 1 ? 'critério' : 'critérios'})` : ''}
        </span>
        <span className="font-display text-heading-md font-bold tabular-nums text-fg">{average == null ? '—' : formatScore(average)}</span>
      </div>
    </div>
  );
}

/** Barras dos critérios numa review publicada. */
export function CriteriaBreakdown({ scores }: { scores: CriterionScore[] }) {
  if (!scores.length) return null;
  return (
    <ul className="space-y-2">
      {scores.map((s) => (
        <li key={s.id} className="grid grid-cols-[minmax(0,8rem)_1fr_2.5rem] items-center gap-3 text-body-sm">
          <span className="truncate text-fg-muted">{s.name}</span>
          <span className="h-1.5 overflow-hidden rounded-full bg-subtle">
            <span className="block h-full rounded-full bg-secondary" style={{ width: `${s.value * 10}%` }} />
          </span>
          <span className="text-right font-medium tabular-nums text-fg">{formatScore(s.value)}</span>
        </li>
      ))}
    </ul>
  );
}
