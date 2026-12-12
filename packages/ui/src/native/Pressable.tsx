import { forwardRef } from 'react';
import { Pressable, type PressableProps, type View } from 'react-native';
import { cssInterop } from 'nativewind';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
cssInterop(AnimatedPressable, { className: 'style' });
const SPRING = { stiffness: 400, damping: 30, mass: 1 };

export interface PressScaleProps extends PressableProps {
  className?: string;
  /** Escala ao pressionar. 0.97 para botões, 0.98 para cards. */
  scaleTo?: number;
}

/** Pressable que encolhe levemente ao toque (desligado com "reduzir movimento"). */
export const PressScale = forwardRef<View, PressScaleProps>(
  ({ scaleTo = 0.97, onPressIn, onPressOut, style, ...props }, ref) => {
    const reduce = useReducedMotion();
    const scale = useSharedValue(1);
    const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
    return (
      <AnimatedPressable
        ref={ref}
        onPressIn={(e) => {
          if (!reduce) scale.value = withSpring(scaleTo, SPRING);
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          scale.value = withSpring(1, SPRING);
          onPressOut?.(e);
        }}
        style={[animated, style as any]}
        {...props}
      />
    );
  }
);
PressScale.displayName = 'PressScale';
