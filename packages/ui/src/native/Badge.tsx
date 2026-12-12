import type { ReactNode } from 'react';
import { View } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import { Text } from './Text';

export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'error';

const box: Record<BadgeVariant, string> = {
  default: 'bg-accent-light',
  secondary: 'bg-secondary-light',
  outline: 'border border-border-strong',
  success: 'bg-success-light',
  warning: 'bg-warning-light',
  error: 'bg-error-light',
};
const label: Record<BadgeVariant, string> = {
  default: 'text-accent-text',
  secondary: 'text-secondary-text',
  outline: 'text-fg-muted',
  success: 'text-success',
  warning: 'text-fg',
  error: 'text-error',
};

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  // Classes de texto (text-xs etc.) passadas pela tela vão para o rótulo; o resto, para a caixa.
  const parts = (className ?? '').split(/\s+/).filter(Boolean);
  const textCls = parts.filter((c) => /^(text-|font-)/.test(c)).join(' ');
  const boxCls = parts.filter((c) => !/^(text-|font-)/.test(c)).join(' ');
  return (
    <View className={cn('self-start rounded-full px-2.5 py-0.5', box[variant], boxCls)}>
      <Text className={cn('text-caption font-medium', label[variant], textCls)}>{children}</Text>
    </View>
  );
}
