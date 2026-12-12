import { forwardRef, type ReactNode } from 'react';
import { ActivityIndicator, type View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import { PressScale } from './Pressable';
import { Text } from './Text';
import { useThemeColors } from './theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  className?: string;
  textClassName?: string;
  style?: StyleProp<ViewStyle>;
}

const container: Record<ButtonVariant, string> = {
  primary: 'bg-accent',
  secondary: 'bg-secondary-light',
  outline: 'border border-border-strong bg-transparent',
  ghost: 'bg-transparent',
  destructive: 'bg-error',
};
// Texto sobre laranja é Carbon (#1B1B1E): branco sobre tangerine não passa no contraste.
const label: Record<ButtonVariant, string> = {
  primary: 'text-accent-foreground',
  secondary: 'text-secondary-text',
  outline: 'text-fg',
  ghost: 'text-accent-text',
  destructive: 'text-error-foreground',
};
const sizes: Record<ButtonSize, [string, string]> = {
  sm: ['h-9 px-3 rounded-lg', 'text-body-sm'],
  md: ['h-12 px-5 rounded-xl', 'text-body-md'],
  lg: ['h-14 px-6 rounded-xl', 'text-body-lg'],
};

export const Button = forwardRef<View, ButtonProps>(
  ({ children, variant = 'primary', size = 'md', loading, disabled, icon, className, textClassName, style, ...props }, ref) => {
    const colors = useThemeColors();
    const inactive = disabled || loading;
    return (
      <PressScale
        ref={ref}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!inactive, busy: !!loading }}
        disabled={inactive}
        className={cn('flex-row items-center justify-center gap-2', container[variant], sizes[size][0], inactive && 'opacity-50', className)}
        style={style}
        {...props}
      >
        {loading ? (
          <ActivityIndicator size="small" color={variant === 'primary' ? colors['accent-foreground'] : colors.fg} />
        ) : (
          icon
        )}
        {typeof children === 'string' ? (
          <Text className={cn('font-semibold', sizes[size][1], label[variant], textClassName)}>{children}</Text>
        ) : (
          children
        )}
      </PressScale>
    );
  }
);
Button.displayName = 'Button';
