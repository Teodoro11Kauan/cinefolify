'use client';

import * as React from 'react';
import { X, CheckCircle, AlertCircle, Info, Loader2 } from 'lucide-react';
import { cn } from '@cinefolify/core/utils';
import { motion, AnimatePresence } from 'motion/react';
import { createPortal } from 'react-dom';

type ToastType = 'default' | 'success' | 'error' | 'warning' | 'info' | 'loading';

interface ToastProps {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  action?: React.ReactNode;
  duration?: number;
  onClose: (id: string) => void;
}

const typeStyles = {
  default: 'border-border',
  success: 'border-success/50 bg-success-light',
  error: 'border-error/50 bg-error-light',
  warning: 'border-warning/50 bg-warning-light',
  info: 'border-accent/50 bg-accent-light',
  loading: 'border-accent/50 bg-accent-light',
};

const iconComponents = {
  default: null,
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertCircle,
  info: Info,
  loading: Loader2,
};

const iconColors = {
  default: 'text-fg-muted',
  success: 'text-success',
  error: 'text-error',
  warning: 'text-warning',
  info: 'text-accent-text',
  loading: 'text-accent-text',
};

export function Toast({ id, type, title, description, action, duration = 5000, onClose }: ToastProps) {
  const Icon = iconComponents[type];
  const [isHovered, setIsHovered] = React.useState(false);

  React.useEffect(() => {
    if (type === 'loading') return;
    const timer = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onClose, type]);

  return (
    <motion.div
      className={cn(
        'relative flex items-start gap-3 p-4 rounded-xl border shadow-strong',
        typeStyles[type]
      )}
      initial={{ opacity: 0, x: 300, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 300, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-3">
          {Icon && (
            <motion.span
              className={cn('flex-shrink-0', iconColors[type])}
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
            </motion.span>
          )}
          <div className="flex-1 min-w-0">
            <motion.p
              className="text-body-md font-medium text-fg"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {title}
            </motion.p>
            {description && (
              <motion.p
                className="text-body-sm text-fg-muted mt-1"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                {description}
              </motion.p>
            )}
          </div>
        </div>
        {action && (
          <motion.div
            className="mt-3"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            {action}
          </motion.div>
        )}
      </div>

      <motion.button
        className={cn(
          'flex-shrink-0 p-1 rounded-lg text-fg-muted hover:text-fg hover:bg-subtle transition-colors',
          isHovered && 'opacity-100'
        )}
        onClick={() => onClose(id)}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: isHovered ? 1 : 0.6, scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        transition={{ duration: 0.15 }}
        aria-label="Fechar notificação"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </motion.button>

      {type !== 'loading' && (
        <motion.div
          className="absolute bottom-0 left-0 right-0 h-0.5"
          style={{ backgroundColor: 'var(--accent)' }}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: duration / 1000, ease: 'linear' }}
        />
      )}
    </motion.div>
  );
}

interface ToastContainerProps {
  toasts: Array<{
    id: string;
    type: ToastType;
    title: string;
    description?: string;
    action?: React.ReactNode;
    duration?: number;
  }>;
  onClose: (id: string) => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

const positionStyles = {
  'top-right': 'top-4 right-4',
  'top-left': 'top-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
};

export function ToastContainer({ toasts, onClose, position = 'top-right' }: ToastContainerProps) {
  if (typeof window === 'undefined') return null;

  return createPortal(
    <div className={cn('fixed z-[700] flex flex-col gap-2 pointer-events-none', positionStyles[position])}>
      {/* AnimatePresence em volta da lista (não do container fixo), senão a saída não anima */}
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto w-full max-w-sm">
            <Toast {...toast} onClose={onClose} />
          </div>
        ))}
      </AnimatePresence>
    </div>,
    document.body
  );
}

// Hook para usar toasts
import { createContext, useContext, useState, useCallback } from 'react';

interface ToastContextType {
  toasts: ToastContainerProps['toasts'];
  toast: (options: Omit<ToastContainerProps['toasts'][0], 'id'>) => string;
  close: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastContainerProps['toasts']>([]);

  const toast = useCallback((options: Omit<ToastContainerProps['toasts'][0], 'id'>) => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((prev) => [...prev, { ...options, id }]);
    return id;
  }, []);

  const close = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, toast, close }}>
      {children}
      <ToastContainer toasts={toasts} onClose={close} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}