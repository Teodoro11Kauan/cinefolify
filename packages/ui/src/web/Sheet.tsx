'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { X } from 'lucide-react';
import { cn } from '@cinefolify/core/utils';
import { motion, AnimatePresence } from 'motion/react';
import { createPortal } from 'react-dom';

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  side?: 'bottom' | 'top' | 'left' | 'right';
  size?: 'sm' | 'md' | 'lg' | 'full';
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  showHandle?: boolean;
}

const sideStyles = {
  bottom: 'bottom-0 left-0 right-0 rounded-t-2xl',
  top: 'top-0 left-0 right-0 rounded-b-2xl',
  left: 'left-0 top-0 bottom-0 rounded-r-2xl',
  right: 'right-0 top-0 bottom-0 rounded-l-2xl',
};

const sizeStyles = {
  sm: 'max-h-[30vh]',
  md: 'max-h-[50vh]',
  lg: 'max-h-[70vh]',
  full: 'max-h-[90vh]',
};

const sideTranslate = {
  bottom: 'translate-y-full',
  top: '-translate-y-full',
  left: '-translate-x-full',
  right: 'translate-x-full',
};

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  side = 'bottom',
  size = 'md',
  closeOnOverlayClick = true,
  closeOnEscape = true,
  showHandle = true,
}: SheetProps) {
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  const handleEscape = React.useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape' && closeOnEscape) {
      onOpenChange(false);
    }
  }, [closeOnEscape, onOpenChange]);

  React.useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [open, handleEscape]);

  if (!isMounted) return null;

  const sheetContent = (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[500] flex"
          style={{
            justifyContent: side === 'left' || side === 'right' ? 'flex-start' : 'center',
            alignItems: side === 'top' || side === 'bottom' ? 'flex-end' : 'center',
          }}
          initial={false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="absolute inset-0 bg-brand-carbon/45 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeOnOverlayClick ? () => onOpenChange(false) : undefined}
          />

          <motion.div
            className={cn(
              'relative w-full bg-bg-elevated border border-border shadow-strong overflow-hidden flex flex-col',
              sideStyles[side],
              sizeStyles[size]
            )}
            style={{
              transformOrigin: side === 'top' ? 'top' : side === 'bottom' ? 'bottom' : side === 'left' ? 'left' : 'right',
            }}
            initial={{ [side === 'left' || side === 'right' ? 'x' : 'y']: sideTranslate[side] }}
            animate={{ [side === 'left' || side === 'right' ? 'x' : 'y']: 0 }}
            exit={{ [side === 'left' || side === 'right' ? 'x' : 'y']: sideTranslate[side] }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {(title || showHandle) && (
              <div className="flex items-center justify-between p-4 border-b border-border">
                {showHandle && (
                  <motion.div
                    className="w-8 h-1 bg-border-strong rounded-full mx-auto"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 }}
                  />
                )}
                {(title || description) && (
                  <div className="flex-1 mx-4">
                    {title && (
                      <motion.h2
                        className="text-heading-md font-semibold text-fg"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                      >
                        {title}
                      </motion.h2>
                    )}
                    {description && (
                      <motion.p
                        className="text-body-sm text-fg-muted mt-1"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 }}
                      >
                        {description}
                      </motion.p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 pb-safe">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof window === 'undefined') return null;

  return createPortal(sheetContent, document.body);
}