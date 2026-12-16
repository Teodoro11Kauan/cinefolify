import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { springs } from '@/lib/motion';

// ============================================================================
// Botões
// ============================================================================

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'quiet';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantClass: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
  destructive: 'btn-destructive',
  quiet: 'btn text-fg-muted hover:text-fg hover:bg-subtle',
};

const sizeClass: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-body-sm',
  md: 'h-10 px-4 text-body-sm',
  lg: 'h-12 px-6 text-body-md',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(variantClass[variant], sizeClass[size], 'active:scale-[0.97] transition-transform', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: 'sm' | 'md'; active?: boolean }>(
  function IconButton({ label, size = 'md', active, className, children, type = 'button', ...props }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={cn(
          'inline-flex items-center justify-center rounded-xl text-fg-muted transition-colors hover:bg-subtle hover:text-fg active:scale-95',
          size === 'sm' ? 'h-8 w-8' : 'h-10 w-10',
          active && 'bg-subtle text-fg',
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

export function Spinner({ className, label = 'Carregando' }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn('inline-flex items-center justify-center', className)}>
      <Loader2 className="h-5 w-5 animate-spin text-fg-muted" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function FullScreenLoader({ label = 'Abrindo o Cinefolify' }: { label?: string }) {
  return (
    <div className="flex h-screen items-center justify-center bg-bg">
      <Spinner label={label} />
    </div>
  );
}

// ============================================================================
// Campos
// ============================================================================

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
  aside,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  htmlFor?: string;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-body-sm font-medium text-fg">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      ) : hint ? (
        <p className="text-caption text-fg-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input(
  { className, invalid, ...props },
  ref
) {
  return <input ref={ref} className={cn('input', invalid && 'input-invalid', className)} aria-invalid={invalid || undefined} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(function Textarea(
  { className, invalid, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      className={cn('input min-h-[96px] resize-y leading-relaxed', invalid && 'input-invalid', className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn('input h-10 py-0 pr-8 cursor-pointer appearance-auto', className)} {...props}>
      {children}
    </select>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-body-sm font-medium text-fg cursor-pointer">
          {label}
        </label>
        {description && <p className="text-caption text-fg-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
          checked ? 'bg-accent border-accent' : 'bg-subtle border-border-strong'
        )}
      >
        <motion.span
          className="absolute left-0.5 h-5 w-5 rounded-full bg-bg-elevated shadow-soft"
          animate={{ x: checked ? 20 : 0 }}
          transition={reduced ? { duration: 0 } : springs.snappy}
        />
      </button>
    </div>
  );
}

// ============================================================================
// Segmentado (abas pequenas) com a pílula deslizando
// ============================================================================

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = 'md',
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; count?: number }[];
  size?: 'sm' | 'md';
  label: string;
  className?: string;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <LayoutGroup id={id}>
      <div role="tablist" aria-label={label} className={cn('inline-flex rounded-xl bg-subtle p-1', className)}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(o.value)}
              className={cn(
                'relative rounded-lg font-medium transition-colors',
                size === 'sm' ? 'px-3 py-1 text-caption' : 'px-3.5 py-1.5 text-body-sm',
                active ? 'text-fg' : 'text-fg-muted hover:text-fg'
              )}
            >
              {active && (
                <motion.span
                  layoutId="pill"
                  className="absolute inset-0 rounded-lg bg-bg-elevated shadow-soft"
                  transition={reduced ? { duration: 0 } : springs.snappy}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {o.label}
                {o.count != null && <span className="text-caption text-fg-muted tabular-nums">{o.count}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

/** Abas de seção (sublinhado que desliza). */
export function Tabs<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; count?: number }[];
  label: string;
  className?: string;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <LayoutGroup id={id}>
      <div role="tablist" aria-label={label} className={cn('flex gap-6 border-b border-border', className)}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(o.value)}
              className={cn(
                'relative -mb-px pb-3 pt-1 text-body-md font-medium transition-colors',
                active ? 'text-fg' : 'text-fg-muted hover:text-fg'
              )}
            >
              <span className="inline-flex items-center gap-2">
                {o.label}
                {o.count != null && (
                  <span className={cn('rounded-full px-1.5 text-caption tabular-nums', active ? 'bg-accent-light text-fg' : 'bg-subtle')}>
                    {o.count}
                  </span>
                )}
              </span>
              {active && (
                <motion.span
                  layoutId="underline"
                  className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-accent"
                  transition={reduced ? { duration: 0 } : springs.snappy}
                />
              )}
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

// ============================================================================
// Pequenos
// ============================================================================

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'secondary' | 'success' | 'warning'; className?: string }) {
  const tones = {
    neutral: 'bg-subtle text-fg-muted',
    // Texto escuro sobre os tons claros: o laranja/azul de texto não passa AA nesses fundos
    accent: 'bg-accent-light text-fg',
    secondary: 'bg-secondary-light text-fg',
    success: 'bg-success-light text-fg',
    warning: 'bg-warning-light text-fg',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-medium', tones[tone], className)}>
      {children}
    </span>
  );
}

export function Chip({
  selected,
  onClick,
  children,
  className,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-body-sm transition-colors active:scale-[0.97]',
        selected
          ? 'border-accent bg-accent-light text-fg'
          : 'border-border bg-bg-elevated text-fg-muted hover:border-border-strong hover:text-fg',
        className
      )}
    >
      {children}
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />;
}

export function EmptyState({
  title,
  children,
  action,
  art,
  className,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  art?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border-strong p-8', className)}>
      {art}
      <h3 className="text-heading-sm text-fg">{title}</h3>
      {children && <div className="max-w-prose text-body-sm text-fg-muted">{children}</div>}
      {action && <div className="mt-1 flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : 'Algo deu errado.';
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-error/40 bg-error-light px-4 py-3 text-body-sm text-fg">
      <span className="flex-1">Não deu para carregar. {message}</span>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-w-[1.5rem] items-center justify-center rounded-md border border-border-strong bg-bg-elevated px-1.5 py-0.5 font-mono text-caption text-fg-muted shadow-soft">
      {children}
    </kbd>
  );
}

export function ProgressBar({ value, className, label }: { value: number; className?: string; label?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-subtle', className)}
    >
      <div className="h-full rounded-full bg-secondary transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}
