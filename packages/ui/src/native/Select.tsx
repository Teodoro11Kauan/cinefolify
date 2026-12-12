import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cn } from '@cinefolify/core/utils';
import { Modal } from './Modal';
import { Text } from './Text';
import { useThemeColors } from './theme';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  value?: string | null;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  className?: string;
}

export function Select({ value, onChange, options, placeholder = 'Selecionar', label, className }: SelectProps) {
  const [open, setOpen] = useState(false);
  const colors = useThemeColors();
  const current = options.find((o) => o.value === value);
  return (
    <View className={cn('gap-1.5', className)}>
      {label && <Text className="text-body-sm font-medium">{label}</Text>}
      <Pressable
        onPress={() => setOpen(true)}
        className="h-12 flex-row items-center justify-between rounded-xl border border-border bg-bg-elevated px-3.5 active:opacity-70"
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${current?.label ?? placeholder}` : current?.label ?? placeholder}
      >
        <Text className={current ? 'text-body-md' : 'text-body-md text-fg-subtle'} numberOfLines={1}>
          {current?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors['fg-muted']} />
      </Pressable>
      <Modal visible={open} onClose={() => setOpen(false)} title={label ?? placeholder}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              disabled={o.disabled}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
              }}
              className={cn('flex-row items-center justify-between border-b border-border py-3.5 active:opacity-60', o.disabled && 'opacity-40')}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled: o.disabled }}
            >
              <Text className={selected ? 'text-body-md font-semibold text-accent-text' : 'text-body-md'}>{o.label}</Text>
              {selected && <Ionicons name="checkmark" size={20} color={colors['accent-text']} />}
            </Pressable>
          );
        })}
      </Modal>
    </View>
  );
}
