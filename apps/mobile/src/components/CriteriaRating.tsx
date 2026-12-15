import { Pressable, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRatingCriteria } from '@cinefolify/core/hooks';
import { clampScore, cn, sortCriteria, weightedScore, type CriterionScore } from '@cinefolify/core/utils';
import { formatRating, Skeleton, Text, useThemeColors } from '@cinefolify/ui';

function starIcon(rating: number, i: number): 'star' | 'star-half' | 'star-outline' {
  const filled = rating / 2 - i;
  return filled >= 1 ? 'star' : filled >= 0.5 ? 'star-half' : 'star-outline';
}

/** 5 estrelas compactas: metade esquerda = meia estrela (1 ponto), direita = inteira (2 pontos). */
export function CompactStars({ value, onChange, size = 24, label }: { value: number | null; onChange: (v: number | null) => void; size?: number; label: string }) {
  const colors = useThemeColors();
  const v = value ?? 0;
  const set = (next: number) => {
    Haptics.selectionAsync();
    // Tocar no mesmo valor limpa (critério volta a "sem nota")
    onChange(next === value ? null : clampScore(next));
  };
  return (
    <View
      className="flex-row"
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 10, now: v, text: value == null ? 'sem nota' : `${formatRating(v)} de 10` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(clampScore(v + (e.nativeEvent.actionName === 'increment' ? 0.5 : -0.5)))}
    >
      {Array.from({ length: 5 }, (_, i) => {
        const icon = value == null ? 'star-outline' : starIcon(v, i);
        return (
          <View key={i} style={{ width: size + 4, height: size }}>
            <Ionicons name={icon} size={size} color={icon === 'star-outline' ? colors['border-strong'] : colors.warning} />
            <View className="absolute inset-0 flex-row">
              <Pressable className="flex-1" onPress={() => set(i * 2 + 1)} hitSlop={{ top: 6, bottom: 6 }} />
              <Pressable className="flex-1" onPress={() => set(i * 2 + 2)} hitSlop={{ top: 6, bottom: 6 }} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Nota por critérios (globais + os seus). Só os critérios com nota entram na
 * média, que respeita o peso de cada um.
 */
export function CriteriaRating({
  userId,
  value,
  onChange,
}: {
  userId: string | null;
  value: CriterionScore[];
  onChange: (next: CriterionScore[]) => void;
}) {
  const router = useRouter();
  const colors = useThemeColors();
  const { data, isLoading } = useRatingCriteria(userId);
  const defs = sortCriteria(
    (data ?? []).map((c) => ({ id: c.id, name: c.name, weight: c.weight, sort_order: c.sort_order, user_id: c.user_id }))
  );
  const byId = new Map(value.map((s) => [s.id, s]));
  const average = weightedScore(value);

  const setScore = (def: (typeof defs)[number], v: number | null) => {
    const rest = value.filter((s) => s.id !== def.id);
    onChange(v == null ? rest : [...rest, { id: def.id, name: def.name, value: v, weight: Number(def.weight ?? 1) || 1 }]);
  };

  if (isLoading) {
    return (
      <View className="gap-2">
        <Skeleton height={40} />
        <Skeleton height={40} />
        <Skeleton height={40} />
      </View>
    );
  }

  return (
    <View className="gap-1">
      {defs.map((def) => {
        const score = byId.get(def.id);
        return (
          <View key={def.id} className="flex-row items-center gap-3 border-b border-border-subtle py-2.5">
            <View className="flex-1">
              <Text className="text-body-sm font-medium">{def.name}</Text>
              <Text className="text-caption text-fg-subtle">
                {Number(def.weight ?? 1) !== 1 ? `peso ${def.weight}` : def.user_id ? 'seu critério' : ' '}
              </Text>
            </View>
            <CompactStars value={score?.value ?? null} onChange={(v) => setScore(def, v)} label={def.name} />
            <Text className={cn('w-9 text-right text-body-sm', score ? 'font-semibold' : 'text-fg-subtle')}>
              {score ? formatRating(score.value) : '—'}
            </Text>
          </View>
        );
      })}
      <View className="mt-2 flex-row items-center justify-between">
        <Pressable
          onPress={() => router.push('/settings' as Href)}
          hitSlop={8}
          className="flex-row items-center gap-1 active:opacity-60"
          accessibilityRole="link"
        >
          <Ionicons name="add-circle-outline" size={16} color={colors['accent-text']} />
          <Text className="text-body-sm font-medium text-accent-text">Criar critério</Text>
        </Pressable>
        <Text className="text-body-sm text-fg-muted">
          Média: <Text className="text-body-sm font-semibold">{average != null ? formatRating(average) : '—'}</Text>
        </Text>
      </View>
    </View>
  );
}
