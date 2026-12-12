'use client';

import * as React from 'react';
import { cn } from '@cinefolify/core/utils';

interface TextProps extends React.HTMLAttributes<HTMLParagraphElement> {
  as?: 'p' | 'span' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  variant?: 'display-xl' | 'display-lg' | 'display-md' | 'display-sm' | 'heading-lg' | 'heading-md' | 'heading-sm' | 'body-lg' | 'body-md' | 'body-sm' | 'caption';
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  family?: 'display' | 'body' | 'mono';
  color?: 'fg' | 'fg-muted' | 'fg-subtle' | 'accent' | 'success' | 'warning' | 'error';
}

const variantStyles = {
  'display-xl': 'text-display-xl font-bold tracking-tight leading-tight font-display',
  'display-lg': 'text-display-lg font-bold tracking-tight leading-tight font-display',
  'display-md': 'text-display-md font-semibold tracking-snug leading-snug font-display',
  'display-sm': 'text-display-sm font-semibold tracking-normal leading-snug font-display',
  'heading-lg': 'text-heading-lg font-semibold leading-snug font-display',
  'heading-md': 'text-heading-md font-semibold leading-snug font-display',
  'heading-sm': 'text-heading-sm font-semibold leading-normal font-display',
  'body-lg': 'text-body-lg font-normal leading-relaxed font-body',
  'body-md': 'text-body-md font-normal leading-relaxed font-body',
  'body-sm': 'text-body-sm font-normal leading-normal font-body',
  caption: 'text-caption font-normal leading-normal font-body',
};

const weightStyles = {
  regular: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

const familyStyles = {
  display: 'font-display',
  body: 'font-body',
  mono: 'font-mono',
};

const colorStyles = {
  fg: 'text-fg',
  'fg-muted': 'text-fg-muted',
  'fg-subtle': 'text-fg-subtle',
  accent: 'text-accent-text',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-error',
};

export const Text = React.forwardRef<HTMLParagraphElement, TextProps>(
  ({ className, as: Component = 'p', variant = 'body-md', weight, family, color, children, ...props }, ref) => {
    const baseClass = cn(
      variantStyles[variant],
      weight && weightStyles[weight],
      family && familyStyles[family],
      color && colorStyles[color],
      className
    );

    return (
      <Component ref={ref} className={baseClass} {...props}>
        {children}
      </Component>
    );
  }
);

Text.displayName = 'Text';