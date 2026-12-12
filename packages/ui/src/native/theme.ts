import { useColorScheme } from 'react-native';
import { lightColors, darkColors } from '../tokens';

/** Cores do tema atual, para props que não aceitam className (placeholder, ícones). */
export function useThemeColors() {
  return useColorScheme() === 'dark' ? darkColors : lightColors;
}

export type ThemeColor = keyof typeof lightColors;
