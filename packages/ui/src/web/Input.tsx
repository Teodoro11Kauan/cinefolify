'use client';

import * as React from 'react';
import { cn } from '@cinefolify/core/utils';
import { inputVariants, type InputVariants } from '@cinefolify/ui/tokens';
import { motion } from 'motion/react';

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart' | 'onAnimationEnd' | 'onAnimationIteration' | 'style'>, InputVariants {
  style?: import('motion/react').MotionStyle;
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({
    className,
    variant = 'default',
    size = 'md',
    hasError = false,
    label,
    hint,
    error,
    leftIcon,
    rightIcon,
    leftElement,
    rightElement,
    id,
    disabled,
    required,
    type = 'text',
    ...props
  }, ref) => {
    const inputId = id || React.useId();
    const errorId = error ? `${inputId}-error` : undefined;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

    const innerRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => innerRef.current as HTMLInputElement);
    const [isFocused, setIsFocused] = React.useState(false);
    const [hasValue, setHasValue] = React.useState(false);

    React.useEffect(() => {
      const input = innerRef.current;
      if (input) {
        setHasValue(input.value.length > 0);
      }
    }, []);

    return (
      <div className="w-full">
        {label && (
          <motion.label
            htmlFor={inputId}
            className="block text-body-sm font-medium text-fg mb-1.5"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {label}
            {required && <span className="text-error ml-1" aria-hidden="true">*</span>}
          </motion.label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-fg-subtle">
              {leftIcon}
            </div>
          )}
          {leftElement && (
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-fg-subtle">
              {leftElement}
            </div>
          )}

          <motion.input
            ref={innerRef}
            id={inputId}
            type={type}
            disabled={disabled}
            required={required}
            aria-describedby={describedBy}
            aria-invalid={hasError || !!error}
            className={cn(
              inputVariants({ variant, size, hasError: hasError || !!error }),
              leftIcon && 'pl-10',
              leftElement && 'pl-10',
              rightIcon && 'pr-10',
              rightElement && 'pr-10',
              className
            )}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onChange={(e) => {
              setHasValue(e.target.value.length > 0);
              props.onChange?.(e);
            }}
            {...props}
          />

          {rightIcon && (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-fg-subtle">
              {rightIcon}
            </div>
          )}
          {rightElement && (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              {rightElement}
            </div>
          )}

          <motion.div
            className="absolute inset-0 rounded-[inherit] pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: isFocused || hasValue ? 1 : 0 }}
            transition={{ duration: 0.15 }}
          >
            <div className="absolute inset-0 border-2 border-accent rounded-[inherit] opacity-0" />
          </motion.div>
        </div>

        {(hint || error) && (
          <motion.p
            id={errorId || hintId}
            className={cn(
              'mt-1.5 text-body-sm transition-colors',
              error ? 'text-error' : 'text-fg-muted'
            )}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {error || hint}
          </motion.p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';