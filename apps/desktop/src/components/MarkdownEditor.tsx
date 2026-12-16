import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  Bold,
  Code,
  EyeOff,
  Heading2,
  Italic,
  Link,
  List,
  ListOrdered,
  Minus,
  Quote,
  Strikethrough,
} from 'lucide-react';
import { applyMarkdownAction, countWords, type MdAction } from '@cinefolify/core/utils';
import { cn } from '@/lib/utils';
import { Markdown } from './Markdown';
import { Segmented } from './ui';

type ViewMode = 'split' | 'write' | 'preview';

const TOOLS: { action: MdAction; label: string; icon: typeof Bold; shortcut?: string }[] = [
  { action: 'bold', label: 'Negrito', icon: Bold, shortcut: 'Ctrl+B' },
  { action: 'italic', label: 'Itálico', icon: Italic, shortcut: 'Ctrl+I' },
  { action: 'strike', label: 'Riscado', icon: Strikethrough },
  { action: 'heading', label: 'Título', icon: Heading2 },
  { action: 'quote', label: 'Citação', icon: Quote },
  { action: 'list', label: 'Lista', icon: List },
  { action: 'ordered', label: 'Lista numerada', icon: ListOrdered },
  { action: 'code', label: 'Código', icon: Code },
  { action: 'link', label: 'Link', icon: Link, shortcut: 'Ctrl+K' },
  { action: 'spoiler', label: 'Spoiler', icon: EyeOff, shortcut: 'Ctrl+Shift+S' },
  { action: 'hr', label: 'Divisória', icon: Minus },
];

/**
 * Editor de markdown com barra, atalhos e prévia lado a lado.
 * O texto continua sendo markdown puro (o que vai para o banco).
 */
export function MarkdownEditor({
  value,
  onChange,
  placeholder,
  label,
  minHeight = 320,
  autoFocus,
  onSubmit,
  invalid,
  footer,
  submitHint = 'Ctrl+Enter publica',
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  label: string;
  minHeight?: number;
  autoFocus?: boolean;
  /** Ctrl+Enter */
  onSubmit?: () => void;
  invalid?: boolean;
  footer?: ReactNode;
  submitHint?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const pendingSelection = useRef<{ start: number; end: number } | null>(null);
  const [mode, setMode] = useState<ViewMode>('split');
  const id = useId();

  // Depois que o React aplica o novo texto, devolve a seleção calculada pela ação
  useEffect(() => {
    const sel = pendingSelection.current;
    if (sel && ref.current) {
      ref.current.focus();
      ref.current.setSelectionRange(sel.start, sel.end);
      pendingSelection.current = null;
    }
  }, [value]);

  const run = useCallback(
    (action: MdAction) => {
      const el = ref.current;
      const sel = el ? { start: el.selectionStart, end: el.selectionEnd } : { start: value.length, end: value.length };
      const result = applyMarkdownAction(value, sel, action);
      pendingSelection.current = result.selection;
      if (result.text === value) {
        el?.setSelectionRange(result.selection.start, result.selection.end);
      }
      onChange(result.text);
    },
    [value, onChange]
  );

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    const k = e.key.toLowerCase();
    if (k === 'enter' && onSubmit) {
      e.preventDefault();
      onSubmit();
    } else if (k === 'b') {
      e.preventDefault();
      run('bold');
    } else if (k === 'i') {
      e.preventDefault();
      run('italic');
    } else if (k === 'k') {
      e.preventDefault();
      run('link');
    } else if (k === 's' && e.shiftKey) {
      e.preventDefault();
      run('spoiler');
    }
  };

  const words = countWords(value);
  const showEditor = mode !== 'preview';
  const showPreview = mode !== 'write';

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border bg-bg-elevated transition-colors',
        invalid ? 'border-error' : 'border-border focus-within:border-accent-text'
      )}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-2 py-1.5">
        <div role="toolbar" aria-label="Formatação" aria-controls={id} className="flex flex-wrap items-center">
          {TOOLS.map(({ action, label: toolLabel, icon: Icon, shortcut }) => (
            <button
              key={action}
              type="button"
              disabled={mode === 'preview'}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => run(action)}
              aria-label={shortcut ? `${toolLabel} (${shortcut})` : toolLabel}
              title={shortcut ? `${toolLabel} · ${shortcut}` : toolLabel}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-subtle hover:text-fg disabled:opacity-40"
            >
              <Icon className="h-4 w-4" aria-hidden />
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <Segmented
            size="sm"
            label="Modo de visualização"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'write', label: 'Escrever' },
              { value: 'split', label: 'Lado a lado' },
              { value: 'preview', label: 'Prévia' },
            ]}
          />
        </div>
      </div>

      <div className={cn('grid', showEditor && showPreview ? 'grid-cols-2 divide-x divide-border' : 'grid-cols-1')}>
        {showEditor && (
          <textarea
            id={id}
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            aria-label={label}
            aria-invalid={invalid || undefined}
            autoFocus={autoFocus}
            spellCheck
            className="w-full resize-none bg-transparent px-5 py-4 font-body text-body-md leading-relaxed text-fg placeholder:text-fg-subtle focus:outline-none"
            style={{ minHeight }}
          />
        )}
        {showPreview && (
          <div className="overflow-y-auto px-5 py-4" style={{ minHeight, maxHeight: Math.max(minHeight, 640) }} aria-live="polite">
            {value.trim() ? (
              <Markdown source={value} />
            ) : (
              <p className="text-body-sm text-fg-subtle">A prévia aparece aqui enquanto você escreve.</p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-4 py-2 text-caption text-fg-muted">
        <span className="tabular-nums">
          {words} {words === 1 ? 'palavra' : 'palavras'}
        </span>
        <span>
          <code className="font-mono">||texto||</code> esconde spoiler
        </span>
        {onSubmit && <span>{submitHint}</span>}
        {footer && <span className="ml-auto">{footer}</span>}
      </div>
    </div>
  );
}
