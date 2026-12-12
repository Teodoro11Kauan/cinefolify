'use client';

import * as React from 'react';
import { cn } from '@cinefolify/core/utils';
import { badgeVariants, type BadgeVariants } from '@cinefolify/ui/tokens';
import { motion } from 'motion/react';

interface BadgeProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart' | 'onAnimationEnd' | 'onAnimationIteration' | 'style'>, BadgeVariants {
  style?: import('motion/react').MotionStyle;
  asChild?: boolean;
  dot?: boolean;
  dotColor?: string;
  animate?: boolean;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({
    className,
    variant = 'default',
    size = 'md',
    asChild = false,
    dot = false,
    dotColor,
    animate = true,
    children,
    ...props
  }, ref) => {
    const Comp = asChild ? 'span' : 'span';

    const baseClass = cn(
      badgeVariants({ variant, size }),
      'inline-flex items-center gap-1.5',
      className
    );

    if (animate) {
      return (
        <motion.span
          ref={ref}
          className={baseClass}
          initial={{ opacity: 0, scale: 0.8, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          {...props}
        >
          {dot && (
            <motion.span
              className="relative flex h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: dotColor }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 400, damping: 20 }}
            />
          )}
          {children}
        </motion.span>
      );
    }

    return (
      <span ref={ref} className={baseClass} {...(props as React.HTMLAttributes<HTMLSpanElement>)}>
        {dot && <span className="relative flex h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dotColor }} />}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';