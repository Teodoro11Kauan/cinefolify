import { useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, type NativeSyntheticEvent, type TextInputSelectionChangeEventData } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { applyMarkdownAction, cn, countWords, type MdAction } from '@cinefolify/core/utils';
import { Segmented, Text, useThemeColors } from '@cinefolify/ui';
import { Markdown } from './Markdown';

const TOOLS: { action: MdAction; icon?: keyof typeof Ionicons.glyphMap; label: string; glyph?: string }[] = [
  { action: 'bold', glyph: 'B', label: 'Negrito' },
  { action: 'italic', glyph: 'I', label: 'Itálico' },
  { action: 'strike', glyph: 'S', label: 'Riscado' },
  { action: 'heading', glyph: 'H', label: 'Título' },
  { action: 'spoiler', icon: 'eye-off-outline', label: 'Spoiler' },
  { action: 'quote', icon: 'chatbox-ellipses-outline', label: 'Citação' },
  { action: 'list', icon: 'list-outline', label: 'Lista' },
  { action: 'ordered', glyph: '1.', label: 'Lista numerada' },
  { action: 'link', icon: 'link-outline', label: 'Link' },
  { action: 'code', icon: 'code-slash-outline', label: 'Código' },
  { action: 'hr', icon: 'remove-outline', label: 'Divisória' },
];

/**
 * Editor de markdown: barra de formatação sobre o texto, alternância
 * Escrever/Prévia (no celular não cabe lado a lado) e contagem de palavras.
 */
export function MarkdownEditor({
  value,
  onChange,
  placeholder,
  minHeight = 220,
  autoFocus,
  footerNote,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  minHeight?: number;
  autoFocus?: boolean;
  /** Texto pequeno no rodapé (ex.: "Rascunho salvo") */
  footerNote?: string | null;
}) {
  const colors = useThemeColors();
  const input = useRef<TextInput>(null);
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [selection, setSelection] = useState({ start: value.length, end: value.length });
  // Seleção controlada só logo depois de uma ação da barra; no resto do tempo o usuário manda
  const [forced, setForced] = useState<{ start: number; end: number } | undefined>(undefined);

  const onSelectionChange = (e: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => {
    setSelection(e.nativeEvent.selection);
    if (forced) setForced(undefined);
  };

  const run = (action: MdAction) => {
    Haptics.selectionAsync();
    const result = applyMarkdownAction(value, selection, action);
    onChange(result.text);
    setSelection(result.selection);
    setForced(result.selection);
    if (mode !== 'write') setMode('write');
    requestAnimationFrame(() => input.current?.focus());
  };

  const words = countWords(value);

  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-bg-elevated">
      <View className="flex-row items-center border-b border-border pr-2">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          contentContainerClassName="items-center gap-0.5 px-1.5 py-1.5"
          className="flex-1"
        >
          {TOOLS.map((t) => (
            <Pressable
              key={t.action}
              onPress={() => run(t.action)}
              className="h-9 min-w-[36px] items-center justify-center rounded-lg px-1.5 active:bg-bg-subtle"
              accessibilityRole="button"
              accessibilityLabel={t.label}
              hitSlop={2}
            >
              {t.icon ? (
                <Ionicons name={t.icon} size={18} color={colors.fg} />
              ) : (
                <Text
                  className={cn(
                    'text-body-md font-semibold',
                    t.action === 'italic' && 'italic',
                    t.action === 'strike' && 'line-through'
                  )}
                >
                  {t.glyph}
                </Text>
              )}
            </Pressable>
          ))}
        </ScrollView>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'write', label: 'Escrever' },
            { value: 'preview', label: 'Prévia' },
          ]}
          accessibilityLabel="Modo do editor"
        />
      </View>

      {mode === 'write' ? (
        <TextInput
          ref={input}
          value={value}
          onChangeText={onChange}
          onSelectionChange={onSelectionChange}
          selection={forced}
          multiline
          autoFocus={autoFocus}
          placeholder={placeholder}
          placeholderTextColor={colors['fg-subtle']}
          textAlignVertical="top"
          className="px-4 py-3 text-body-md text-fg"
          style={{ minHeight, fontFamily: 'Poppins_400Regular' }}
          accessibilityLabel="Texto"
          scrollEnabled={false}
        />
      ) : (
        <View className="px-4 py-3" style={{ minHeight }}>
          {value.trim() ? (
            <Markdown source={value} revealAll />
          ) : (
            <Text className="text-body-sm text-fg-subtle">Nada para mostrar ainda.</Text>
          )}
        </View>
      )}

      <View className="flex-row items-center justify-between border-t border-border px-4 py-2">
        <Text className="text-caption text-fg-subtle">
          {words === 1 ? '1 palavra' : `${words} palavras`}
        </Text>
        {footerNote ? <Text className="text-caption text-fg-subtle">{footerNote}</Text> : null}
      </View>
    </View>
  );
}

/** Dica curta da sintaxe, para mostrar embaixo do editor. */
export function MarkdownHint() {
  return (
    <Text className="text-caption text-fg-subtle">
      **negrito**, *itálico*, ||spoiler||, {'>'} citação, - lista. A prévia mostra como vai ficar.
    </Text>
  );
}
