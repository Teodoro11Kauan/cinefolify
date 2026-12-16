import { Fragment, useCallback, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { parseMarkdown, type MdBlock, type MdInline } from '@cinefolify/core/utils';
import { cn } from '@/lib/utils';

/**
 * Renderiza o markdown do Cinefolify a partir da árvore do core.
 * Nada de innerHTML: cada nó vira um elemento React, então não há XSS.
 * Spoilers (||texto||) ficam cobertos até um clique ou Enter.
 */
export function Markdown({ source, className, revealSpoilers = false }: { source: string | null | undefined; className?: string; revealSpoilers?: boolean }) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());

  const reveal = useCallback((id: number) => {
    setRevealed((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const isRevealed = (id: number) => revealSpoilers || revealed.has(id);

  const inline = (nodes: MdInline[], keyPrefix: string): ReactNode =>
    nodes.map((n, i) => {
      const key = `${keyPrefix}-${i}`;
      switch (n.type) {
        case 'text':
          return <Fragment key={key}>{n.text}</Fragment>;
        case 'br':
          return <br key={key} />;
        case 'strong':
          return <strong key={key} className="font-semibold">{inline(n.children, key)}</strong>;
        case 'em':
          return <em key={key}>{inline(n.children, key)}</em>;
        case 'strike':
          return <del key={key}>{inline(n.children, key)}</del>;
        case 'code':
          return <code key={key}>{n.text}</code>;
        case 'link':
          return (
            <a key={key} href={n.href} target="_blank" rel="noopener noreferrer nofollow">
              {inline(n.children, key)}
            </a>
          );
        case 'spoiler': {
          const open = isRevealed(n.id);
          const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              reveal(n.id);
            }
          };
          return (
            <span
              key={key}
              className="spoiler"
              data-revealed={open}
              role={open ? undefined : 'button'}
              tabIndex={open ? undefined : 0}
              aria-label={open ? undefined : 'Spoiler escondido. Ative para revelar.'}
              onClick={() => reveal(n.id)}
              onKeyDown={open ? undefined : onKey}
            >
              {inline(n.children, key)}
            </span>
          );
        }
      }
    });

  const block = (b: MdBlock, i: number): ReactNode => {
    const key = `b${i}`;
    switch (b.type) {
      case 'heading': {
        const Tag = (['h2', 'h3', 'h4'] as const)[b.level - 1];
        return <Tag key={key}>{inline(b.children, key)}</Tag>;
      }
      case 'paragraph':
        return <p key={key}>{inline(b.children, key)}</p>;
      case 'quote':
        return <blockquote key={key}>{b.children.map((c, j) => block(c, i * 1000 + j))}</blockquote>;
      case 'list':
        return b.ordered ? (
          <ol key={key} start={b.start}>
            {b.items.map((item, j) => (
              <li key={j}>{inline(item, `${key}-${j}`)}</li>
            ))}
          </ol>
        ) : (
          <ul key={key}>
            {b.items.map((item, j) => (
              <li key={j}>{inline(item, `${key}-${j}`)}</li>
            ))}
          </ul>
        );
      case 'code':
        return (
          <pre key={key}>
            <code>{b.text}</code>
          </pre>
        );
      case 'hr':
        return <hr key={key} />;
    }
  };

  if (!blocks.length) return null;
  return <div className={cn('md', className)}>{blocks.map(block)}</div>;
}
