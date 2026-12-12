import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { cn } from '@cinefolify/core/utils';
import { Text } from './Text';
import { useThemeColors } from './theme';

// Nota do Cinefolify: 0 a 10, passo 0,5. Na tela são 5 estrelas, cada meia estrela vale 1 ponto.

function starIcon(rating: number, i: number): 'star' | 'star-half' | 'star-outline' {
  const filled = rating / 2 - i;
  return filled >= 1 ? 'star' : filled >= 0.5 ? 'star-half' : 'star-outline';
}

export function formatRating(value: number) {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Estrelas só para leitura. */
export function RatingStars({ rating, size = 16, showValue, className }: { rating: number; size?: number; showValue?: boolean; className?: string }) {
  const colors = useThemeColors();
  return (
    <View className={cn('flex-row items-center gap-0.5', className)} accessibilityLabel={`Nota ${formatRating(rating)} de 10`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Ionicons key={i} name={starIcon(rating, i)} size={size} color={starIcon(rating, i) === 'star-outline' ? colors['border-strong'] : colors.warning} />
      ))}
      {showValue && <Text className="ml-1 text-body-sm font-semibold">{formatRating(rating)}</Text>}
    </View>
  );
}

/**
 * Entrada de nota: toque na metade esquerda de uma estrela dá meia, na direita dá inteira.
 * Botões − / + ajustam de 0,5 em 0,5 (e servem para leitor de tela).
 */
export function RatingInput({ value, onChange, size = 36 }: { value: number; onChange: (v: number) => void; size?: number }) {
  const colors = useThemeColors();
  const set = (v: number) => {
    const next = Math.min(10, Math.max(0, Math.round(v * 2) / 2));
    if (next !== value) Haptics.selectionAsync();
    onChange(next);
  };
  return (
    <View className="items-center gap-3">
      <View
        className="flex-row"
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Nota"
        accessibilityValue={{ min: 0, max: 10, now: value, text: `${formatRating(value)} de 10` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? 0.5 : -0.5))}
      >
        {Array.from({ length: 5 }, (_, i) => (
          <View key={i} style={{ width: size + 6, height: size }}>
            <Ionicons name={starIcon(value, i)} size={size} color={starIcon(value, i) === 'star-outline' ? colors['border-strong'] : colors.warning} />
            <View className="absolute inset-0 flex-row">
              <Pressable className="flex-1" onPress={() => set(i * 2 + 1)} hitSlop={{ top: 8, bottom: 8 }} />
              <Pressable className="flex-1" onPress={() => set(i * 2 + 2)} hitSlop={{ top: 8, bottom: 8 }} />
            </View>
          </View>
        ))}
      </View>
      <View className="flex-row items-center gap-4">
        <Pressable onPress={() => set(value - 0.5)} hitSlop={10} accessibilityLabel="Diminuir nota" className="h-9 w-9 items-center justify-center rounded-full bg-bg-subtle active:opacity-60">
          <Ionicons name="remove" size={20} color={colors.fg} />
        </Pressable>
        <Text className="min-w-[64px] text-center text-heading-lg">{formatRating(value)}</Text>
        <Pressable onPress={() => set(value + 0.5)} hitSlop={10} accessibilityLabel="Aumentar nota" className="h-9 w-9 items-center justify-center rounded-full bg-bg-subtle active:opacity-60">
          <Ionicons name="add" size={20} color={colors.fg} />
        </Pressable>
      </View>
    </View>
  );
}
