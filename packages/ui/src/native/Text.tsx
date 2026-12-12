import { forwardRef } from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { cn } from '@cinefolify/core/utils';

type Variant =
  | 'display-xl' | 'display-lg' | 'display-md' | 'display-sm'
  | 'heading-lg' | 'heading-md' | 'heading-sm'
  | 'body-lg' | 'body-md' | 'body-sm' | 'caption';

export interface TextProps extends RNTextProps {
  className?: string;
  variant?: Variant;
}

// No nativo cada peso de uma fonte customizada é uma família separada:
// `font-bold` sozinho não troca Poppins Regular por Poppins Bold.
// Aqui o peso/tamanho do className vira a família certa, e as classes de peso
// saem (fontWeight junto de fonte customizada faz o Android cair na do sistema).
const WEIGHT = /\bfont-(bold|semibold|medium|normal|regular)\b/g;

function familyFor(classes: string) {
  if (/\bfont-display\b/.test(classes) || /\btext-(display|heading)-/.test(classes)) {
    return /\bfont-body\b/.test(classes) ? null : 'Comfortaa_700Bold';
  }
  if (/\bfont-bold\b/.test(classes)) return 'Poppins_700Bold';
  if (/\bfont-semibold\b/.test(classes)) return 'Poppins_600SemiBold';
  if (/\bfont-medium\b/.test(classes)) return 'Poppins_500Medium';
  return 'Poppins_400Regular';
}

export const Text = forwardRef<RNText, TextProps>(({ className, variant, style, ...props }, ref) => {
  const classes = cn('text-fg', variant && `text-${variant}`, className);
  const fontFamily = familyFor(classes);
  return (
    <RNText
      ref={ref}
      className={classes.replace(WEIGHT, '').replace(/\bfont-(display|body)\b/g, '').trim()}
      // fontWeight normal: a família já é o peso (o text-heading-* do preset traz fontWeight)
      style={[fontFamily ? { fontFamily, fontWeight: 'normal' } : null, style]}
      {...props}
    />
  );
});
Text.displayName = 'Text';
