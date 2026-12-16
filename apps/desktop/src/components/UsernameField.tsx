import { Check, Loader2, X } from 'lucide-react';
import { useDebounce, useUsernameAvailability, type UsernameStatus } from '@cinefolify/core/hooks';
import { usernameSchema, validationError } from '@cinefolify/core/utils';
import { cn } from '@/lib/utils';
import { Field, Input } from './ui';

/** Campo de @username com checagem de disponibilidade (debounce de 450 ms). */
export function useUsernameCheck(value: string, currentUserId: string | null) {
  const debounced = useDebounce(value, 450);
  const { status } = useUsernameAvailability(debounced, currentUserId);
  const formatError = value ? validationError(usernameSchema, value) : null;
  // Enquanto o debounce não alcança o valor atual, ainda está conferindo
  const effective: UsernameStatus = formatError ? 'invalid' : debounced.trim().toLowerCase() !== value.trim().toLowerCase() ? 'checking' : status;
  const ok = !formatError && (effective === 'available' || effective === 'mine');
  return { status: effective, formatError, ok };
}

export function UsernameField({
  id,
  value,
  onChange,
  check,
  error,
  label = 'Nome de usuário',
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  check: ReturnType<typeof useUsernameCheck>;
  error?: string | null;
  label?: string;
}) {
  const hint = (() => {
    if (check.formatError) return { tone: 'error', text: check.formatError, icon: null };
    switch (check.status) {
      case 'checking':
        return { tone: 'muted', text: 'Conferindo…', icon: <Loader2 className="h-3.5 w-3.5 animate-spin" /> };
      case 'available':
        return { tone: 'ok', text: 'Disponível', icon: <Check className="h-3.5 w-3.5" /> };
      case 'mine':
        return { tone: 'ok', text: 'Esse é o seu', icon: <Check className="h-3.5 w-3.5" /> };
      case 'taken':
        return { tone: 'error', text: 'Já tem dono. Tente outro.', icon: <X className="h-3.5 w-3.5" /> };
      default:
        return { tone: 'muted', text: 'Letras sem acento, números e _ (3 a 30).', icon: null };
    }
  })();

  return (
    <Field label={label} htmlFor={id} error={error}>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-subtle">@</span>
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s/g, ''))}
          autoComplete="username"
          maxLength={30}
          className="pl-8"
          invalid={!!error || hint.tone === 'error'}
          aria-describedby={`${id}-hint`}
        />
      </div>
      {!error && (
        <p
          id={`${id}-hint`}
          aria-live="polite"
          className={cn('flex items-center gap-1 text-caption', hint.tone === 'ok' ? 'text-success' : hint.tone === 'error' ? 'text-error' : 'text-fg-muted')}
        >
          {hint.icon}
          {hint.text}
        </p>
      )}
    </Field>
  );
}
