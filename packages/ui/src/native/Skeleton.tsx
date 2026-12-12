import { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { cn } from '@cinefolify/core/utils';

export interface SkeletonProps {
  className?: string;
  style?: StyleProp<ViewStyle>;
  width?: number | `${number}%`;
  height?: number;
  circle?: boolean;
}

/** Bloco de carregamento com pulso suave de opacidade (parado com "reduzir movimento"). */
export function Skeleton({ className, style, width, height = 16, circle }: SkeletonProps) {
  const reduce = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    opacity.value = withRepeat(withTiming(0.5, { duration: 800, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [reduce, opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: circle ? 9999 : 8 }, animated, style]}
    >
      <View className={cn('flex-1 bg-bg-subtle', className)} style={{ borderRadius: circle ? 9999 : 8 }} />
    </Animated.View>
  );
}

export function SkeletonText({ lines = 2 }: { lines?: number }) {
  return (
    <View className="gap-2">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} height={14} width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </View>
  );
}
