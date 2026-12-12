import { forwardRef } from 'react';
import { View, type ViewProps } from 'react-native';
import { cn } from '@cinefolify/core/utils';

export interface CardProps extends ViewProps {
  className?: string;
}

export const Card = forwardRef<View, CardProps>(({ className, ...props }, ref) => (
  <View ref={ref} className={cn('rounded-2xl border border-border bg-bg-elevated p-4', className)} {...props} />
));
Card.displayName = 'Card';
