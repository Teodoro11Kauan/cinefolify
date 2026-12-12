import { Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { cn } from '@cinefolify/core/utils';
import { Text } from './Text';

export interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  className?: string;
  accessibilityLabel?: string;
}

export function Segmented<T extends string>({ value, onChange, options, className, accessibilityLabel }: SegmentedProps<T>) {
  return (
    <View className={cn('flex-row rounded-xl bg-bg-subtle p-1', className)} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              if (!active) Haptics.selectionAsync();
              onChange(o.value);
            }}
            className={cn('flex-1 items-center rounded-lg py-2', active && 'bg-bg-elevated shadow-sm')}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
          >
            <Text className={cn('text-body-sm', active ? 'font-semibold' : 'text-fg-muted')}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
