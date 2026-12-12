import { forwardRef, View, ViewStyle, StyleSheet } from 'react-native';
import { cn } from '@cinefolify/core/utils';

interface BoxProps {
  children: React.ReactNode;
  className?: string;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'outlined' | 'interactive';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  radius?: 'md' | 'lg' | 'xl' | 'full';
  flex?: number;
  flexDirection?: 'row' | 'column';
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  gap?: number;
}

const paddingStyles: Record<string, ViewStyle> = {
  none: {},
  sm: { padding: 16 },
  md: { padding: 24 },
  lg: { padding: 32 },
};

const radiusStyles: Record<string, ViewStyle> = {
  md: { borderRadius: 8 },
  lg: { borderRadius: 12 },
  xl: { borderRadius: 16 },
  full: { borderRadius: 9999 },
};

const variantStyles: Record<string, ViewStyle> = {
  default: { backgroundColor: '#F9FBF2', borderWidth: 1, borderColor: '#E3E6DA' },
  elevated: { backgroundColor: '#F9FBF2', borderWidth: 1, borderColor: '#E3E6DA', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  outlined: { backgroundColor: '#F9FBF2', borderWidth: 2, borderColor: '#E3E6DA' },
  interactive: { backgroundColor: '#F9FBF2', borderWidth: 1, borderColor: '#E3E6DA' },
};

export const Box = forwardRef<typeof View, BoxProps>(
  (
    {
      children,
      className,
      style,
      variant = 'default',
      padding = 'md',
      radius = 'lg',
      flex,
      flexDirection,
      alignItems,
      justifyContent,
      gap,
      ...props
    },
    ref
  ) => {
    const baseStyle: ViewStyle = [
      variantStyles[variant],
      paddingStyles[padding],
      radiusStyles[radius],
      { flex, flexDirection, alignItems, justifyContent, gap },
      style,
    ];

    return (
      <View ref={ref} style={baseStyle} {...props}>
        {children}
      </View>
    );
  }
);

Box.displayName = 'Box';