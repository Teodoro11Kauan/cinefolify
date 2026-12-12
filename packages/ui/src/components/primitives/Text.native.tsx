import { forwardRef, Text as RNText, StyleSheet, TextStyle } from 'react-native';
import { cn } from '@cinefolify/core/utils';

interface TextProps {
  children: React.ReactNode;
  className?: string;
  style?: TextStyle;
  variant?: 'display-xl' | 'display-lg' | 'display-md' | 'display-sm' | 'heading-lg' | 'heading-md' | 'heading-sm' | 'body-lg' | 'body-md' | 'body-sm' | 'caption';
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  family?: 'display' | 'body' | 'mono';
  color?: 'fg' | 'fg-muted' | 'fg-subtle' | 'accent' | 'success' | 'warning' | 'error';
  numberOfLines?: number;
  ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip';
}

const variantStyles: Record<string, TextStyle> = {
  'display-xl': { fontSize: 48, lineHeight: 56, fontWeight: '700', letterSpacing: -1.5, fontFamily: 'Comfortaa_700Bold' },
  'display-lg': { fontSize: 36, lineHeight: 44, fontWeight: '700', letterSpacing: -1, fontFamily: 'Comfortaa_700Bold' },
  'display-md': { fontSize: 28, lineHeight: 36, fontWeight: '600', letterSpacing: -0.5, fontFamily: 'Comfortaa_700Bold' },
  'display-sm': { fontSize: 22, lineHeight: 30, fontWeight: '600', letterSpacing: 0, fontFamily: 'Comfortaa_700Bold' },
  'heading-lg': { fontSize: 20, lineHeight: 28, fontWeight: '600', letterSpacing: 0, fontFamily: 'Comfortaa_700Bold' },
  'heading-md': { fontSize: 18, lineHeight: 26, fontWeight: '600', letterSpacing: 0, fontFamily: 'Comfortaa_700Bold' },
  'heading-sm': { fontSize: 16, lineHeight: 24, fontWeight: '600', letterSpacing: 0, fontFamily: 'Comfortaa_700Bold' },
  'body-lg': { fontSize: 18, lineHeight: 28, fontWeight: '400', letterSpacing: 0, fontFamily: 'Poppins_400Regular' },
  'body-md': { fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0, fontFamily: 'Poppins_400Regular' },
  'body-sm': { fontSize: 14, lineHeight: 20, fontWeight: '400', letterSpacing: 0, fontFamily: 'Poppins_400Regular' },
  'caption': { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0, fontFamily: 'Poppins_400Regular' },
};

const weightStyles: Record<string, TextStyle> = {
  regular: { fontWeight: '400' },
  medium: { fontWeight: '500' },
  semibold: { fontWeight: '600' },
  bold: { fontWeight: '700' },
};

const familyStyles: Record<string, TextStyle> = {
  display: { fontFamily: 'Comfortaa_700Bold' },
  body: { fontFamily: 'Poppins_400Regular' },
  mono: { fontFamily: 'JetBrainsMono-Regular' },
};

const colorStyles: Record<string, TextStyle> = {
  fg: { color: '#373F51' },
  'fg-muted': { color: '#646B7D' },
  'fg-subtle': { color: '#8A90A0' },
  accent: { color: '#CA460B' },
  success: { color: '#2F7A52' },
  warning: { color: '#E8A33D' },
  error: { color: '#F4743B' },
};

export const Text = forwardRef<typeof RNText, TextProps>(
  (
    {
      children,
      className,
      style,
      variant = 'body-md',
      weight,
      family,
      color,
      numberOfLines,
      ellipsizeMode,
      ...props
    },
    ref
  ) => {
    const baseStyle: TextStyle = [
      variantStyles[variant],
      weight && weightStyles[weight],
      family && familyStyles[family],
      color && colorStyles[color],
      style,
    ];

    return (
      <RNText
        ref={ref}
        style={baseStyle}
        numberOfLines={numberOfLines}
        ellipsizeMode={ellipsizeMode}
        {...props}
      >
        {children}
      </RNText>
    );
  }
);

Text.displayName = 'Text';