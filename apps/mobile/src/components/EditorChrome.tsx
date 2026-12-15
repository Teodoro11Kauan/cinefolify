import type { ReactNode } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Segmented, Text, useThemeColors } from '@cinefolify/ui';
import { Poster } from './Poster';
import { VISIBILITY_OPTIONS } from './bits';

/** Barra do topo dos editores: fechar à esquerda, título no meio, publicar à direita. */
export function EditorHeader({
  title,
  onClose,
  onSubmit,
  submitLabel,
  submitting,
  disabled,
}: {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  submitLabel: string;
  submitting?: boolean;
  disabled?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-2 border-b border-border-subtle bg-bg px-3 pb-2" style={{ paddingTop: insets.top + 6 }}>
      <Pressable onPress={onClose} hitSlop={8} className="h-11 w-11 items-center justify-center rounded-full active:bg-bg-subtle" accessibilityRole="button" accessibilityLabel="Fechar">
        <Ionicons name="close" size={24} color={colors.fg} />
      </Pressable>
      <Text className="flex-1 text-heading-sm" numberOfLines={1}>
        {title}
      </Text>
      <Button size="sm" onPress={onSubmit} loading={submitting} disabled={disabled}>
        {submitLabel}
      </Button>
    </View>
  );
}

/** Faixa com o pôster e o nome do título sobre o qual se escreve. */
export function TitleStrip({ name, posterPath, kind, children }: { name: string; posterPath: string | null | undefined; kind: string; children?: ReactNode }) {
  return (
    <View className="flex-row items-center gap-3">
      <Poster path={posterPath} title={name} size="xs" rounded="rounded-md" />
      <View className="flex-1 gap-0.5">
        <Text className="text-caption uppercase tracking-widest text-fg-subtle">{kind}</Text>
        <Text className="text-heading-sm" numberOfLines={2}>
          {name || 'Carregando…'}
        </Text>
        {children}
      </View>
    </View>
  );
}

export type Visibility = 'public' | 'followers' | 'private';

const VISIBILITY_HINT: Record<Visibility, string> = {
  public: 'Aparece no título, no seu perfil e no feed de todo mundo.',
  followers: 'Só quem segue você vê.',
  private: 'Fica só para você, como um diário.',
};

export function VisibilityPicker({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  return (
    <View className="gap-2">
      <Text className="text-body-sm font-semibold">Quem pode ver</Text>
      <Segmented value={value} onChange={onChange} options={VISIBILITY_OPTIONS} accessibilityLabel="Quem pode ver" />
      <Text className="text-caption text-fg-muted">{VISIBILITY_HINT[value]}</Text>
    </View>
  );
}

export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={() => onChange(!value)} className="flex-row items-center gap-3 py-1" accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View className="flex-1">
        <Text className="text-body-sm font-semibold">{label}</Text>
        {hint ? <Text className="text-caption text-fg-muted">{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors['border-strong'] }} thumbColor="#F9FBF2" />
    </Pressable>
  );
}
