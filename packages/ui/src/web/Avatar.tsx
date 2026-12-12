'use client';

import * as React from 'react';
import { cn } from '@cinefolify/core/utils';
import { getInitials } from '@cinefolify/core/utils';
import { motion } from 'motion/react';

interface AvatarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart' | 'onAnimationEnd' | 'onAnimationIteration' | 'style'> {
  style?: import('motion/react').MotionStyle;
  src?: string | null;
  alt?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  shape?: 'circle' | 'square';
  status?: 'online' | 'offline' | 'busy' | 'away';
}

const sizeStyles = {
  xs: 'w-6 h-6 text-caption',
  sm: 'w-8 h-8 text-body-sm',
  md: 'w-10 h-10 text-body-md',
  lg: 'w-12 h-12 text-body-lg',
  xl: 'w-16 h-16 text-heading-md',
  '2xl': 'w-24 h-24 text-display-sm',
};

const statusStyles = {
  online: 'bg-success',
  offline: 'bg-border',
  busy: 'bg-error',
  away: 'bg-warning',
};

const statusSizeStyles = {
  xs: 'w-1.5 h-1.5',
  sm: 'w-2 h-2',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
  xl: 'w-4 h-4',
  '2xl': 'w-5 h-5',
};

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, src, alt, name, size = 'md', shape = 'circle', status, children, ...props }, ref) => {
    const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';
    const sizeClass = sizeStyles[size];
    const statusSizeClass = statusSizeStyles[size];

    const [imageError, setImageError] = React.useState(false);

    if (children) {
      return (
        <motion.div
          ref={ref}
          className={cn('relative inline-flex shrink-0 overflow-hidden', shapeClass, sizeClass, className)}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          {...props}
        >
          {children}
          {status && (
            <motion.span
              className={cn(
                'absolute bottom-0 right-0 border-2 border-bg-elevated',
                statusStyles[status],
                statusSizeClass,
                shape === 'circle' ? 'rounded-full' : 'rounded'
              )}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            />
          )}
        </motion.div>
      );
    }

    return (
      <motion.div
        ref={ref}
        className={cn('relative inline-flex shrink-0 overflow-hidden bg-subtle', shapeClass, sizeClass, className)}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        {...props}
      >
        {src && !imageError ? (
          <img
            src={src}
            alt={alt || name || 'Avatar'}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-accent-light text-accent-text font-semibold font-display">
            {name ? getInitials(name) : '?'}
          </div>
        )}
        {status && (
          <motion.span
            className={cn(
              'absolute bottom-0 right-0 border-2 border-bg-elevated',
              statusStyles[status],
              statusSizeClass,
              shape === 'circle' ? 'rounded-full' : 'rounded'
            )}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          />
        )}
      </motion.div>
    );
  }
);

Avatar.displayName = 'Avatar';

export const AvatarGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { max?: number; size?: AvatarProps['size'] }>(
  ({ className, max = 5, size = 'md', children, ...props }, ref) => {
    const kids = React.Children.toArray(children).slice(0, max);
    const remaining = React.Children.count(children) - max;

    return (
      <div ref={ref} className={cn('flex -space-x-2', className)} {...props}>
        {kids.map((child, index) => (
          <motion.div
            key={index}
            style={{ zIndex: kids.length - index }}
            initial={{ opacity: 0, x: index * 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 20 }}
          >
            {React.cloneElement(child as React.ReactElement, { size })}
          </motion.div>
        ))}
        {remaining > 0 && (
          <motion.div
            className={cn(sizeStyles[size], 'flex items-center justify-center bg-subtle text-fg-muted font-medium font-display border-2 border-bg-elevated')}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: kids.length * 0.05, type: 'spring', stiffness: 300, damping: 20 }}
          >
            +{remaining}
          </motion.div>
        )}
      </div>
    );
  }
);
AvatarGroup.displayName = 'AvatarGroup';