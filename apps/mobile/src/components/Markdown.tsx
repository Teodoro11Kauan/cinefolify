import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { parseMarkdown, type MdBlock, type MdInline } from '@cinefolify/core/utils';
import { cn } from '@cinefolify/core/utils';
import { Text } from '@cinefolify/ui';

/**
 * Renderiza o markdown do Cinefolify com componentes nativos (sem WebView,
 * sem HTML). Spoilers ||assim|| ficam tarjados até um toque.
 */
export function Markdown({
  source,
  className,
  revealAll = false,
  compact = false,
}: {
  source: string | null | undefined;
  className?: string;
  /** Mostra spoilers direto (ex.: no preview de quem escreve) */
  revealAll?: boolean;
  /** Fonte menor, para cards */
  compact?: boolean;
}) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
  const reveal = (id: number) => setRevealed((prev) => new Set(prev).add(id));
  const ctx: Ctx = { revealed, reveal, revealAll, compact };

  if (!blocks.length) return null;
  return <View className={cn('gap-3', className)}>{blocks.map((b, i) => renderBlock(b, i, ctx))}</View>;
}

interface Ctx {
  revealed: Set<number>;
  reveal: (id: number) => void;
  revealAll: boolean;
  compact: boolean;
}

const bodyClass = (ctx: Ctx) => (ctx.compact ? 'text-body-sm' : 'text-body-md');

// O Text do @cinefolify/ui escolhe a família pela classe; a mono vai por style
const MONO = { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) };

function renderBlock(b: MdBlock, key: number, ctx: Ctx): ReactNode {
  switch (b.type) {
    case 'heading':
      return (
        <Text
          key={key}
          accessibilityRole="header"
          className={cn(
            'font-display text-fg',
            b.level === 1 ? 'text-heading-lg' : b.level === 2 ? 'text-heading-md' : 'text-heading-sm'
          )}
        >
          {renderInline(b.children, ctx)}
        </Text>
      );
    case 'paragraph':
      return (
        <Text key={key} className={bodyClass(ctx)}>
          {renderInline(b.children, ctx)}
        </Text>
      );
    case 'quote':
      return (
        <View key={key} className="gap-2 border-l-2 border-secondary pl-3">
          {b.children.map((c, i) => (
            <Fragment key={i}>{renderBlockMuted(c, i, ctx)}</Fragment>
          ))}
        </View>
      );
    case 'list':
      return (
        <View key={key} className="gap-1.5">
          {b.items.map((item, i) => (
            <View key={i} className="flex-row gap-2 pr-2">
              <Text className={cn(bodyClass(ctx), 'min-w-[18px] text-fg-muted')}>{b.ordered ? `${b.start + i}.` : '•'}</Text>
              <Text className={cn(bodyClass(ctx), 'flex-1')}>{renderInline(item, ctx)}</Text>
            </View>
          ))}
        </View>
      );
    case 'code':
      return (
        <View key={key} className="rounded-xl bg-bg-subtle px-3 py-2.5">
          <Text className="text-body-sm" style={MONO}>
            {b.text}
          </Text>
        </View>
      );
    case 'hr':
      return <View key={key} className="my-1 h-px bg-border" />;
  }
}

function renderBlockMuted(b: MdBlock, key: number, ctx: Ctx): ReactNode {
  if (b.type === 'paragraph') {
    return (
      <Text key={key} className={cn(bodyClass(ctx), 'italic text-fg-muted')}>
        {renderInline(b.children, ctx)}
      </Text>
    );
  }
  return renderBlock(b, key, ctx);
}

function renderInline(nodes: MdInline[], ctx: Ctx): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.type) {
      case 'text':
        return n.text;
      case 'br':
        return '\n';
      case 'strong':
        return (
          <Text key={i} className="font-semibold">
            {renderInline(n.children, ctx)}
          </Text>
        );
      case 'em':
        return (
          <Text key={i} className="italic">
            {renderInline(n.children, ctx)}
          </Text>
        );
      case 'strike':
        return (
          <Text key={i} className="text-fg-muted line-through">
            {renderInline(n.children, ctx)}
          </Text>
        );
      case 'code':
        return (
          <Text key={i} className="bg-bg-subtle text-body-sm" style={MONO}>
            {` ${n.text} `}
          </Text>
        );
      case 'link':
        return (
          <Text
            key={i}
            className="text-accent-text underline"
            accessibilityRole="link"
            onPress={() => Linking.openURL(n.href).catch(() => undefined)}
          >
            {renderInline(n.children, ctx)}
          </Text>
        );
      case 'spoiler': {
        const open = ctx.revealAll || ctx.revealed.has(n.id);
        if (open) {
          return (
            <Text key={i} className="bg-warning-light">
              {renderInline(n.children, ctx)}
            </Text>
          );
        }
        // Tarja: o texto continua lá (mantém o tamanho), mas na mesma cor do fundo
        return (
          <Text
            key={i}
            onPress={() => ctx.reveal(n.id)}
            accessibilityRole="button"
            accessibilityLabel="Spoiler escondido. Toque para revelar."
            className="bg-fg-muted text-fg-muted"
            suppressHighlighting
          >
            {renderInline(n.children, ctx)}
          </Text>
        );
      }
    }
  });
}

/** Aviso no lugar do texto: review marcada com spoiler ou conteúdo à frente do que a pessoa já viu. */
export function SpoilerGate({ children, hidden, message, onReveal }: { children?: ReactNode; hidden: boolean; message?: string | null; onReveal: () => void }) {
  if (!hidden) return <>{children}</>;
  return (
    <Pressable
      onPress={onReveal}
      className="rounded-xl border border-dashed border-warning bg-warning-light px-4 py-3 active:opacity-70"
      accessibilityRole="button"
      accessibilityLabel={`${message ?? 'Tem spoiler aqui.'} Toque para ler mesmo assim.`}
    >
      <Text className="text-body-sm font-semibold">{message ?? 'Tem spoiler aqui.'}</Text>
      <Text className="text-caption text-fg-muted">Toque para ler mesmo assim.</Text>
    </Pressable>
  );
}
