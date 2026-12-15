import { useEffect, type ReactNode } from 'react';
import { Pressable, View, type PressableProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { cn } from '@cinefolify/core/utils';
import { Text, useThemeColors } from '@cinefolify/ui';

type IconName = keyof typeof Ionicons.glyphMap;

/** Botão só de ícone, com alvo de toque de 44pt e rótulo para leitor de tela. */
export function IconButton({
  icon,
  label,
  onPress,
  color,
  size = 22,
  className,
  disabled,
  ...rest
}: { icon: IconName; label: string; color?: string; size?: number; className?: string } & Omit<PressableProps, 'children'>) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      className={cn('h-11 w-11 items-center justify-center rounded-full active:bg-bg-subtle', disabled && 'opacity-40', className)}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...rest}
    >
      <Ionicons name={icon} size={size} color={color ?? colors.fg} />
    </Pressable>
  );
}

/**
 * Cabeçalho das telas internas: voltar à esquerda, título editorial alinhado
 * à esquerda (não centralizado) e ações à direita.
 */
export function ScreenHeader({
  title,
  subtitle,
  right,
  onBack,
  transparent,
}: {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  onBack?: () => void;
  transparent?: boolean;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View
      className={cn('flex-row items-center gap-1 px-2 pb-2', !transparent && 'border-b border-border-subtle bg-bg')}
      style={{ paddingTop: insets.top + 4 }}
    >
      <IconButton icon="chevron-back" label="Voltar" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} />
      <View className="flex-1 pr-2">
        {title ? (
          <Text className="text-heading-sm" numberOfLines={1}>
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text className="text-caption text-fg-muted" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View className="flex-row items-center">{right}</View> : null}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  const colors = useThemeColors();
  return (
    <View className={cn('items-center gap-3 px-6 py-12', className)}>
      <View className="h-16 w-16 items-center justify-center rounded-full bg-bg-subtle">
        <Ionicons name={icon} size={30} color={colors['fg-subtle']} />
      </View>
      <Text className="text-center text-heading-sm">{title}</Text>
      {description ? <Text className="text-center text-body-sm text-fg-muted">{description}</Text> : null}
      {action}
    </View>
  );
}

/** Coração com "pulo" de mola ao curtir (sem animação se o sistema pede menos movimento). */
export function LikeButton({
  liked,
  count,
  onPress,
  disabled,
  size = 20,
}: {
  liked: boolean;
  count: number;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
}) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const press = () => {
    if (!liked) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!reduced) {
      scale.value = withSequence(
        withSpring(liked ? 0.85 : 1.25, { stiffness: 400, damping: 12 }),
        withSpring(1, { stiffness: 300, damping: 14 })
      );
    }
    onPress();
  };

  return (
    <Pressable
      onPress={press}
      disabled={disabled}
      hitSlop={10}
      className="min-h-[36px] flex-row items-center gap-1.5 active:opacity-60"
      accessibilityRole="button"
      accessibilityState={{ selected: liked, disabled }}
      accessibilityLabel={`${liked ? 'Descurtir' : 'Curtir'}, ${count} ${count === 1 ? 'curtida' : 'curtidas'}`}
    >
      <Animated.View style={style}>
        <Ionicons name={liked ? 'heart' : 'heart-outline'} size={size} color={liked ? colors.accent : colors['fg-muted']} />
      </Animated.View>
      <Text className={cn('text-body-sm', liked ? 'font-semibold text-fg' : 'text-fg-muted')}>{count}</Text>
    </Pressable>
  );
}

/** Contador de comentários clicável. */
export function CommentCount({ count, onPress }: { count: number; onPress?: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      hitSlop={10}
      className="min-h-[36px] flex-row items-center gap-1.5 active:opacity-60"
      accessibilityRole="button"
      accessibilityLabel={`${count} ${count === 1 ? 'comentário' : 'comentários'}`}
    >
      <Ionicons name="chatbubble-outline" size={18} color={colors['fg-muted']} />
      <Text className="text-body-sm text-fg-muted">{count}</Text>
    </Pressable>
  );
}

const VIS_LABEL = { public: 'Público', followers: 'Seguidores', private: 'Só você' } as const;
const VIS_ICON = { public: 'globe-outline', followers: 'people-outline', private: 'lock-closed-outline' } as const;

export function VisibilityTag({ visibility }: { visibility: 'public' | 'followers' | 'private' | null | undefined }) {
  const colors = useThemeColors();
  if (!visibility || visibility === 'public') return null;
  return (
    <View className="flex-row items-center gap-1" accessibilityLabel={`Visibilidade: ${VIS_LABEL[visibility]}`}>
      <Ionicons name={VIS_ICON[visibility]} size={13} color={colors['fg-subtle']} />
      <Text className="text-caption text-fg-subtle">{VIS_LABEL[visibility]}</Text>
    </View>
  );
}

export const VISIBILITY_OPTIONS = [
  { value: 'public' as const, label: 'Público' },
  { value: 'followers' as const, label: 'Seguidores' },
  { value: 'private' as const, label: 'Só eu' },
];

/** Barra de progresso fina (séries). */
export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <View
      className={cn('h-1.5 overflow-hidden rounded-full bg-bg-subtle', className)}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: pct, text: `${pct}%` }}
    >
      <View className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
    </View>
  );
}

/**
 * Entrada com mola: desloca 12px e aparece. `index` dá o atraso (stagger 0.06s,
 * no máximo 8 itens para listas longas não ficarem lentas).
 */
export function Enter({ index = 0, children, className }: { index?: number; children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => {
      progress.value = withSpring(1, { stiffness: 260, damping: 24 });
    }, Math.min(index, 8) * 60);
    return () => clearTimeout(t);
  }, [index, progress, reduced]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 12 }],
  }));
  return (
    <Animated.View style={style} className={className}>
      {children}
    </Animated.View>
  );
}
