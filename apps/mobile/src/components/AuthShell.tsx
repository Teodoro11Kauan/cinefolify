import type { ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, useThemeColors } from '@cinefolify/ui';
import { Enter } from './bits';

const logoCharcoal = require('../../assets/brand/logotype-charcoal.png');
const logoIvory = require('../../assets/brand/logotype-ivory.png');
const mascot = require('../../assets/brand/mascot.png');

/**
 * Moldura das telas de entrada: logotipo pequeno no topo, mascote espiando
 * à direita e título grande alinhado à esquerda.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  back,
  showMascot = true,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  back?: boolean;
  showMascot?: boolean;
}) {
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colors = useThemeColors();
  return (
    <KeyboardAvoidingView className="flex-1 bg-bg" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, flexGrow: 1 }}
        contentContainerClassName="px-6"
      >
        <View className="flex-row items-center justify-between">
          {back ? (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
              hitSlop={10}
              className="-ml-2 h-11 w-11 items-center justify-center rounded-full active:bg-bg-subtle"
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <Ionicons name="chevron-back" size={24} color={colors.fg} />
            </Pressable>
          ) : (
            <Image source={scheme === 'dark' ? logoIvory : logoCharcoal} style={{ width: 120, height: 68 }} resizeMode="contain" accessibilityLabel="Cinefolify" />
          )}
        </View>

        <View className="mt-6 flex-row items-end">
          <Enter className="flex-1 gap-2 pr-2">
            <Text className="text-display-md">{title}</Text>
            {subtitle ? <Text className="text-body-md text-fg-muted">{subtitle}</Text> : null}
          </Enter>
          {showMascot ? (
            <Enter index={2}>
              <Image source={mascot} style={{ width: 92, height: 86, transform: [{ rotate: '8deg' }] }} resizeMode="contain" accessibilityIgnoresInvertColors accessible={false} />
            </Enter>
          ) : null}
        </View>

        <Enter index={1} className="mt-8 gap-4">
          {children}
        </Enter>

        {footer ? <View className="mt-auto pt-10">{footer}</View> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Divisor "ou" entre o formulário e o botão do Google. */
export function OrDivider() {
  return (
    <View className="flex-row items-center gap-3 py-1">
      <View className="h-px flex-1 bg-border" />
      <Text className="text-caption text-fg-subtle">ou</Text>
      <View className="h-px flex-1 bg-border" />
    </View>
  );
}

/** Barrinha de força da senha (0–4). */
export function StrengthMeter({ score }: { score: 0 | 1 | 2 | 3 | 4 }) {
  const labels = ['', 'Fraca', 'Razoável', 'Boa', 'Forte'];
  const tones = ['bg-border', 'bg-error', 'bg-warning', 'bg-secondary', 'bg-success'];
  return (
    <View className="gap-1">
      <View className="flex-row gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <View key={i} className={`h-1 flex-1 rounded-full ${i <= score ? tones[score] : 'bg-border'}`} />
        ))}
      </View>
      {score > 0 ? <Text className="text-caption text-fg-muted">Senha {labels[score].toLowerCase()}</Text> : null}
    </View>
  );
}
