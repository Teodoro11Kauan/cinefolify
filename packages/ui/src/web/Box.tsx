'use client';

import * as React from 'react';
import { cn } from '@cinefolify/core/utils';
import type { HTMLMotionProps } from 'motion/react';
import { motion } from 'motion/react';

interface BoxProps extends HTMLMotionProps<'div'> {
  asChild?: boolean;
  variant?: 'default' | 'elevated' | 'outlined' | 'interactive';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  radius?: 'md' | 'lg' | 'xl' | 'full';
  children: React.ReactNode;
}

const paddingStyles = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

const radiusStyles = {
  md: 'rounded-lg',
  lg: 'rounded-xl',
  xl: 'rounded-2xl',
  full: 'rounded-full',
};

const variantStyles = {
  default: 'bg-bg-elevated border border-border',
  elevated: 'bg-bg-elevated border border-border shadow-medium',
  outlined: 'bg-bg-elevated border-2 border-border',
  interactive: 'bg-bg-elevated border border-border hover:shadow-medium hover:border-border-strong cursor-pointer transition-all duration-200',
};

export const Box = React.forwardRef<HTMLDivElement, BoxProps>(
  ({ className, asChild = false, variant = 'default', padding = 'md', radius = 'lg', children, animate, initial, exit, transition, ...props }, ref) => {
    const Component = asChild ? React.Fragment : 'div';

    const baseClass = cn(
      variantStyles[variant],
      paddingStyles[padding],
      radiusStyles[radius],
      className
    );

    if (animate || initial || exit) {
      return (
        <motion.div
          ref={ref}
          className={baseClass}
          animate={animate}
          initial={initial}
          exit={exit}
          transition={transition}
          {...props}
        >
          {children}
        </motion.div>
      );
    }

    return (
      <Component ref={ref} className={baseClass} {...(props as React.HTMLAttributes<HTMLDivElement>)}>
        {children}
      </Component>
    );
  }
);

Box.displayName = 'Box';