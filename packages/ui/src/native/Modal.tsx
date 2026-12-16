import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal as RNModal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { useThemeColors } from './theme';

export interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  /** Rodapé fixo (botões), fora da área com rolagem. */
  footer?: ReactNode;
}

/** Folha que sobe de baixo. Toque no fundo ou no X fecha; o botão voltar do Android também. */
export function Modal({ visible, onClose, title, description, children, footer }: ModalProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  return (
    <RNModal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView className="flex-1 justify-end" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable className="absolute inset-0 bg-[#1B1B1E]/55" onPress={onClose} accessibilityLabel="Fechar" accessibilityRole="button" />
        <View className="max-h-[90%] rounded-t-3xl bg-bg" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
          <View className="mt-2.5 h-1 w-10 self-center rounded-full bg-border-strong" />
          {(title || description) && (
            <View className="flex-row items-start gap-3 px-5 pb-2 pt-4">
              <View className="flex-1 gap-1">
                {title && <Text className="text-heading-md">{title}</Text>}
                {description && <Text className="text-body-sm text-fg-muted">{description}</Text>}
              </View>
              <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Fechar">
                <Ionicons name="close" size={24} color={colors['fg-muted']} />
              </Pressable>
            </View>
          )}
          <ScrollView className="px-5" contentContainerClassName="pb-4 pt-2" keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer && <View className="flex-row gap-3 border-t border-border px-5 pt-3">{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

export interface ActionSheetOption {
  label: string;
  onPress: () => void;
  destructive?: boolean;
}

export function ActionSheet({
  visible,
  onClose,
  title,
  options,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  options: ActionSheetOption[];
}) {
  return (
    <Modal visible={visible} onClose={onClose} title={title}>
      {options.map((o) => (
        <Pressable
          key={o.label}
          onPress={() => {
            onClose();
            o.onPress();
          }}
          className="border-b border-border py-4 active:opacity-60"
          accessibilityRole="button"
        >
          <Text className={o.destructive ? 'text-body-md font-medium text-error' : 'text-body-md font-medium'}>{o.label}</Text>
        </Pressable>
      ))}
    </Modal>
  );
}
