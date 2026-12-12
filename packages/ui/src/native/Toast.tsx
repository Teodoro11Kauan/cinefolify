import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { cn } from '@cinefolify/core/utils';
import { Text } from './Text';
import { useThemeColors } from './theme';

export type ToastType = 'default' | 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface ToastOptions {
  type?: ToastType;
  title: string;
  description?: string;
  /** ms; 0 = fica até fechar. Padrão 3500. */
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
}

interface ToastContextType {
  toast: (options: ToastOptions) => string;
  close: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

const ICON: Record<ToastType, keyof typeof Ionicons.glyphMap> = {
  default: 'information-circle',
  info: 'information-circle',
  success: 'checkmark-circle',
  error: 'alert-circle',
  warning: 'warning',
  loading: 'time',
};

function ToastView({ item, onClose }: { item: ToastItem; onClose: (id: string) => void }) {
  const colors = useThemeColors();
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    const d = item.duration ?? 3500;
    if (d > 0) timer.current = setTimeout(() => onClose(item.id), d);
    return () => clearTimeout(timer.current);
  }, [item, onClose]);
  const tone = item.type === 'error' ? colors.error : item.type === 'success' ? colors.success : item.type === 'warning' ? colors.warning : colors.secondary;
  return (
    <Animated.View
      entering={FadeInUp.springify().stiffness(300).damping(26)}
      exiting={FadeOutUp.duration(160)}
      layout={LinearTransition.springify().stiffness(300).damping(30)}
    >
      <Pressable
        onPress={() => onClose(item.id)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className="flex-row items-start gap-3 rounded-2xl border border-border bg-bg-elevated px-4 py-3 shadow-md"
      >
        <Ionicons name={ICON[item.type ?? 'default']} size={20} color={tone} style={{ marginTop: 1 }} />
        <View className="flex-1 gap-0.5">
          <Text className="text-body-sm font-semibold">{item.title}</Text>
          {item.description && <Text className="text-caption text-fg-muted">{item.description}</Text>}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const insets = useSafeAreaInsets();
  const close = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);
  const toast = useCallback((options: ToastOptions) => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((prev) => [...prev.slice(-2), { ...options, id }]);
    return id;
  }, []);
  const value = useMemo(() => ({ toast, close }), [toast, close]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <View pointerEvents="box-none" className={cn('absolute left-4 right-4 gap-2')} style={{ top: insets.top + 8 }}>
        {toasts.map((t) => (
          <ToastView key={t.id} item={t} onClose={close} />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast precisa estar dentro de <ToastProvider>');
  return ctx;
}
