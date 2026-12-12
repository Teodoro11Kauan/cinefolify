'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@cinefolify/core/utils';
import { buttonVariants, type ButtonVariants } from '@cinefolify/ui/tokens';
import { motion, type HTMLMotionProps } from 'motion/react';

interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart' | 'onAnimationEnd' | 'onAnimationIteration'>, ButtonVariants {
  asChild?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  animateTap?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className,
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    asChild = false,
    loading = false,
    leftIcon,
    rightIcon,
    animateTap = true,
    disabled,
    children,
    style,
    ...props
  }, ref) => {
    const Comp = asChild ? Slot : 'button';
    const isDisabled = disabled || loading;

    const baseClass = cn(
      buttonVariants({ variant, size, fullWidth }),
      'relative inline-flex items-center justify-center',
      className
    );

    const tapAnimation = animateTap
      ? { whileTap: { scale: 0.97 } }
      : {};

    return (
      <motion.button
        ref={ref}
        className={baseClass}
        disabled={isDisabled}
        style={style as React.ComponentProps<typeof motion.button>['style']}
        {...tapAnimation}
        {...props}
      >
        {loading ? (
          <>
            <motion.span
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            </motion.span>
            <span className="sr-only">Carregando...</span>
          </>
        ) : (
          <>
            {leftIcon && (
              <motion.span
                className="flex-shrink-0"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
              >
                {leftIcon}
              </motion.span>
            )}
            <span className="relative z-10">{children}</span>
            {rightIcon && (
              <motion.span
                className="flex-shrink-0"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
              >
                {rightIcon}
              </motion.span>
            )}
          </>
        )}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';