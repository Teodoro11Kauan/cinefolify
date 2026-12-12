import { forwardRef, useState, type ReactNode } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cn } from '@cinefolify/core/utils';
import { Text } from './Text';
import { useThemeColors } from './theme';

export interface InputProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  /** Mostra um X para limpar quando há texto. */
  onClear?: () => void;
  /** Classes do contêiner (margem, largura). */
  className?: string;
  inputClassName?: string;
}

export const Input = forwardRef<TextInput, InputProps>(
  ({ label, hint, error, leftIcon, onClear, className, inputClassName, multiline, onFocus, onBlur, ...props }, ref) => {
    const colors = useThemeColors();
    const [focused, setFocused] = useState(false);
    return (
      <View className={cn('gap-1.5', className)}>
        {label && <Text className="text-body-sm font-medium text-fg">{label}</Text>}
        <View
          className={cn(
            'flex-row items-center gap-2 rounded-xl border bg-bg-elevated px-3.5',
            multiline ? 'min-h-[96px] items-start py-3' : 'h-12',
            error ? 'border-error' : focused ? 'border-secondary' : 'border-border'
          )}
        >
          {leftIcon}
          <TextInput
            ref={ref}
            multiline={multiline}
            textAlignVertical={multiline ? 'top' : 'center'}
            placeholderTextColor={colors['fg-subtle']}
            selectionColor={colors.accent}
            className={cn('flex-1 text-body-md text-fg', inputClassName)}
            style={{ fontFamily: 'Poppins_400Regular' }}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            accessibilityLabel={props.accessibilityLabel ?? label ?? props.placeholder}
            {...props}
          />
          {onClear && !!props.value && (
            <Pressable onPress={onClear} hitSlop={10} accessibilityRole="button" accessibilityLabel="Limpar">
              <Ionicons name="close-circle" size={18} color={colors['fg-subtle']} />
            </Pressable>
          )}
        </View>
        {error ? (
          <Text className="text-caption text-error">{error}</Text>
        ) : hint ? (
          <Text className="text-caption text-fg-muted">{hint}</Text>
        ) : null}
      </View>
    );
  }
);
Input.displayName = 'Input';
